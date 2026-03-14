import { describe, it, expect } from 'vitest';
import prisma from '../src/lib/prisma.js';

const EXPECTED_ADVISOR_NAMES = [
  'Solution Architect',
  "Devil's Advocate",
  'McKinsey Consultant',
  'SaaS GTM Engineer',
];

describe('Advisor model', () => {
  it('should have 4 default advisors after seeding', async () => {
    const advisors = await prisma.advisor.findMany();
    expect(advisors).toHaveLength(4);
  });

  it('should have all expected advisor names', async () => {
    const advisors = await prisma.advisor.findMany();
    const names = advisors.map((a) => a.name).sort();
    expect(names).toEqual([...EXPECTED_ADVISOR_NAMES].sort());
  });

  it('should have all default advisors as public with no creator', async () => {
    const advisors = await prisma.advisor.findMany();
    for (const advisor of advisors) {
      expect(advisor.isPublic).toBe(true);
      expect(advisor.creatorId).toBeNull();
    }
  });

  it('should have non-empty systemPrompt for each advisor', async () => {
    const advisors = await prisma.advisor.findMany();
    for (const advisor of advisors) {
      expect(advisor.systemPrompt).toBeTruthy();
      expect(advisor.systemPrompt.length).toBeGreaterThan(10);
    }
  });
});
