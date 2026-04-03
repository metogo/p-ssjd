import { describe, it, expect } from 'vitest'
import {
  calcCPD,
  calcResidualValue,
  calcConsumedPercent,
  calcHeldDays,
  parseDateToLocalMs,
} from '../../src/utils/cpd'

describe('calcCPD', () => {
  it('正常情况：3000元用1000天 = 3元/天', () => {
    expect(calcCPD(3000, 1000)).toBe(3)
  })

  it('保留两位小数', () => {
    expect(calcCPD(100, 3)).toBe(33.33)
  })

  it('寿命为0时返回0', () => {
    expect(calcCPD(3000, 0)).toBe(0)
  })

  it('负寿命返回0', () => {
    expect(calcCPD(3000, -1)).toBe(0)
  })

  it('价格为0时返回0', () => {
    expect(calcCPD(0, 365)).toBe(0)
  })

  it('负价格返回0', () => {
    expect(calcCPD(-100, 365)).toBe(0)
  })
})

describe('calcResidualValue', () => {
  it('刚买入，持有0天，剩余价值等于购入价', () => {
    expect(calcResidualValue(3000, 3, 0)).toBe(3000)
  })

  it('持有500天，CPD=3，剩余 3000-1500=1500', () => {
    expect(calcResidualValue(3000, 3, 500)).toBe(1500)
  })

  it('完全折旧后，剩余价值为0，不返回负数', () => {
    expect(calcResidualValue(3000, 3, 1001)).toBe(0)
  })

  it('价格为负数返回0', () => {
    expect(calcResidualValue(-100, 1, 0)).toBe(0)
  })

  it('天数为负数返回0', () => {
    expect(calcResidualValue(3000, 3, -1)).toBe(0)
  })
})

describe('calcConsumedPercent', () => {
  it('正常：持有365天，寿命730天 = 50%', () => {
    expect(calcConsumedPercent(365, 730)).toBe(50)
  })

  it('超出寿命时最多返回100%', () => {
    expect(calcConsumedPercent(1000, 365)).toBe(100)
  })

  it('第0天返回0%', () => {
    expect(calcConsumedPercent(0, 365)).toBe(0)
  })

  it('寿命为0时返回0', () => {
    expect(calcConsumedPercent(100, 0)).toBe(0)
  })

  it('负天数返回0', () => {
    expect(calcConsumedPercent(-1, 365)).toBe(0)
  })
})

describe('calcHeldDays', () => {
  it('今天购入，持有0天', () => {
    const today = new Date()
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    expect(calcHeldDays(dateStr)).toBe(0)
  })

  it('昨天购入，持有1天', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const dateStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    expect(calcHeldDays(dateStr)).toBe(1)
  })

  it('未来日期返回0', () => {
    expect(calcHeldDays('2099-01-01')).toBe(0)
  })
})

describe('parseDateToLocalMs', () => {
  it('解析 2024-01-15 为本地时间', () => {
    const result = parseDateToLocalMs('2024-01-15')
    const expected = new Date(2024, 0, 15).getTime()
    expect(result).toBe(expected)
  })

  it('同一日期两次解析结果一致', () => {
    expect(parseDateToLocalMs('2023-06-01')).toBe(parseDateToLocalMs('2023-06-01'))
  })

  it('月份边界：12月31日', () => {
    const result = parseDateToLocalMs('2024-12-31')
    const expected = new Date(2024, 11, 31).getTime()
    expect(result).toBe(expected)
  })
})
