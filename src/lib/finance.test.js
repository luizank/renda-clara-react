import assert from 'node:assert/strict'
import test from 'node:test'
import { parseNumber, simulateCompound } from './finance.js'

test('parseNumber accepts decimal commas and leaves empty values at zero', () => {
  assert.equal(parseNumber('12,5'), 12.5)
  assert.equal(parseNumber(''), 0)
})

test('compound simulation includes the initial amount and month-end contributions', () => {
  const result = simulateCompound({
    initialAmount: 100,
    monthlyContribution: 10,
    interestRate: 0,
    ratePeriod: 'year',
    months: 12,
  })

  assert.equal(result.balance, 220)
  assert.equal(result.totalInvested, 220)
  assert.equal(result.interestEarned, 0)
  assert.equal(result.points.length, 13)
})

test('annual rate is converted to an effective monthly rate', () => {
  const result = simulateCompound({
    initialAmount: 1000,
    monthlyContribution: 100,
    interestRate: 12,
    ratePeriod: 'year',
    months: 12,
  })

  assert.ok(Math.abs(result.balance - 2384.65) < 0.01)
  assert.equal(result.periodLabel, '1 ano')
})
