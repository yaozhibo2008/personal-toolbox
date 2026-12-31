import { useMemo, useState } from 'react'
import { StatusMessage } from '../components/StatusMessage'
import { ToolIntro } from '../components/ToolIntro'
import { ACTIVITIES, calcHealth, type ActivityId, type Sex } from '../lib/bmi'

export function BmiTool() {
  const [height, setHeight] = useState('170')
  const [weight, setWeight] = useState('65')
  const [age, setAge] = useState('28')
  const [sex, setSex] = useState<Sex>('male')
  const [activity, setActivity] = useState<ActivityId>('light')

  const result = useMemo(
    () =>
      calcHealth({
        heightCm: Number(height),
        weightKg: Number(weight),
        age: Number(age),
        sex,
        activity,
      }),
    [activity, age, height, sex, weight],
  )

  return (
    <section className="tool-panel">
      <ToolIntro
        title="BMI 与热量计算"
        summary="输入身高体重和日常活动量，本地估算 BMI、基础代谢和每天大概消耗多少热量。结果只作生活参考，不能代替医生诊断。"
        example="身高 170 cm、体重 65 kg、28 岁男性、轻度活动，BMI 大约 22.5，属于正常范围。"
        onFillExample={() => {
          setHeight('170')
          setWeight('65')
          setAge('28')
          setSex('male')
          setActivity('light')
        }}
      />

      <div className="toolbar wrap">
        <label className="inline-field">
          身高（cm）
          <input value={height} onChange={(e) => setHeight(e.target.value)} inputMode="decimal" />
        </label>
        <label className="inline-field">
          体重（kg）
          <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" />
        </label>
        <label className="inline-field">
          年龄
          <input value={age} onChange={(e) => setAge(e.target.value)} inputMode="numeric" />
        </label>
        <label className="inline-field">
          性别
          <select value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
            <option value="male">男</option>
            <option value="female">女</option>
          </select>
        </label>
      </div>

      <div className="chip-row">
        {ACTIVITIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={activity === item.id ? 'chip is-active' : 'chip'}
            onClick={() => setActivity(item.id)}
            title={item.hint}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="muted">{ACTIVITIES.find((item) => item.id === activity)?.hint}</p>

      {'error' in result && <StatusMessage tone="error">{result.error}</StatusMessage>}

      {'bmi' in result && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span>BMI</span>
              <strong>{result.bmi}</strong>
            </div>
            <div className="stat-card">
              <span>中国成人标准</span>
              <strong className="stat-small">{result.category}</strong>
            </div>
            <div className="stat-card">
              <span>基础代谢 BMR</span>
              <strong className="stat-small">{result.bmr} 千卡/天</strong>
            </div>
            <div className="stat-card">
              <span>每日总消耗 TDEE</span>
              <strong className="stat-small">{result.tdee} 千卡/天</strong>
            </div>
          </div>

          <div className="bmi-scale" aria-hidden="true">
            <div className="bmi-scale-bar">
              <span className="bmi-seg thin">偏瘦</span>
              <span className="bmi-seg normal">正常</span>
              <span className="bmi-seg over">超重</span>
              <span className="bmi-seg obese">肥胖</span>
            </div>
            <i className="bmi-marker" style={{ left: `${result.marker}%` }} />
            <div className="bmi-scale-labels">
              <span>15</span>
              <span>18.5</span>
              <span>24</span>
              <span>28</span>
              <span>35</span>
            </div>
          </div>

          <StatusMessage tone="info">{result.hint}</StatusMessage>

          <div className="format-list">
            <div className="format-row">
              <span>减脂参考</span>
              <code>
                {result.cut.low} ~ {result.cut.high} 千卡/天
              </code>
            </div>
            <div className="format-row">
              <span>维持体重</span>
              <code>{result.keep} 千卡/天</code>
            </div>
            <div className="format-row">
              <span>增肌参考</span>
              <code>
                {result.bulk.low} ~ {result.bulk.high} 千卡/天
              </code>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
