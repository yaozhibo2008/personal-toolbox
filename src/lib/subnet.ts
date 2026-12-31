export interface SubnetResult {
  ip: string
  cidr: number
  network: string
  broadcast: string
  mask: string
  wildcard: string
  firstHost: string
  lastHost: string
  total: number
  usable: number
  ipClass: string
  privateHint: string
  binary: {
    ip: string
    mask: string
    network: string
  }
}

function ipToInt(ip: string): number {
  const parts = ip.split('.').map((part) => Number(part))
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error('IPv4 地址必须是 4 段 0~255 的数字，例如 192.168.1.10。')
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]
}

function intToIp(value: number): string {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.')
}

function intToBinary(value: number): string {
  return intToIp(value)
    .split('.')
    .map((part) => Number(part).toString(2).padStart(8, '0'))
    .join('.')
}

function maskToCidr(mask: string): number {
  const value = ipToInt(mask)
  const bits = value.toString(2).padStart(32, '0')
  if (!/^1*0*$/.test(bits)) throw new Error('子网掩码必须是连续的 1 后面跟连续的 0，例如 255.255.255.0。')
  return bits.indexOf('0') === -1 ? 32 : bits.indexOf('0')
}

function classify(ipInt: number): { ipClass: string; privateHint: string } {
  const first = (ipInt >>> 24) & 255
  const second = (ipInt >>> 16) & 255
  let ipClass = 'E 类（保留）'
  if (first <= 127) ipClass = 'A 类'
  else if (first <= 191) ipClass = 'B 类'
  else if (first <= 223) ipClass = 'C 类'
  else if (first <= 239) ipClass = 'D 类（组播）'

  let privateHint = '这是公网地址段。'
  if (first === 10) privateHint = '这是 A 类私有地址（10.0.0.0/8）。'
  else if (first === 172 && second >= 16 && second <= 31) privateHint = '这是 B 类私有地址（172.16.0.0/12）。'
  else if (first === 192 && second === 168) privateHint = '这是 C 类私有地址（192.168.0.0/16）。'
  else if (first === 127) privateHint = '这是本机回环地址。'
  return { ipClass, privateHint }
}

/** 解析 192.168.1.10/24 或 “IP + 掩码” 两种写法 */
export function parseSubnetInput(ipOrCidr: string, maskOrPrefix: string): { ip: string; cidr: number } {
  const raw = ipOrCidr.trim()
  if (raw.includes('/')) {
    const [ip, prefix] = raw.split('/')
    const cidr = Number(prefix)
    if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) throw new Error('CIDR 前缀必须是 0 到 32 的整数。')
    ipToInt(ip)
    return { ip, cidr }
  }
  ipToInt(raw)
  const extra = maskOrPrefix.trim()
  if (!extra) throw new Error('请填写 CIDR 前缀（如 24）或子网掩码（如 255.255.255.0）。')
  if (/^\d+$/.test(extra)) {
    const cidr = Number(extra)
    if (cidr < 0 || cidr > 32) throw new Error('CIDR 前缀必须是 0 到 32 的整数。')
    return { ip: raw, cidr }
  }
  return { ip: raw, cidr: maskToCidr(extra) }
}

/** 本地计算 IPv4 子网信息 */
export function calculateSubnet(ip: string, cidr: number): SubnetResult {
  const ipInt = ipToInt(ip)
  const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0
  const wildcard = (~mask) >>> 0
  const network = (ipInt & mask) >>> 0
  const broadcast = (network | wildcard) >>> 0
  const total = 2 ** (32 - cidr)
  const usable = cidr >= 31 ? (cidr === 32 ? 1 : 2) : Math.max(0, total - 2)
  const firstHost = cidr >= 31 ? network : network + 1
  const lastHost = cidr >= 31 ? broadcast : broadcast - 1
  const { ipClass, privateHint } = classify(ipInt)
  return {
    ip,
    cidr,
    network: intToIp(network),
    broadcast: intToIp(broadcast),
    mask: intToIp(mask),
    wildcard: intToIp(wildcard),
    firstHost: intToIp(firstHost >>> 0),
    lastHost: intToIp(lastHost >>> 0),
    total,
    usable,
    ipClass,
    privateHint,
    binary: {
      ip: intToBinary(ipInt),
      mask: intToBinary(mask),
      network: intToBinary(network),
    },
  }
}
