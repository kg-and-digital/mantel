import { DEMO_PASSWORD } from '../e2e/fixtures.ts'

/** The synthetic account `npm run seed:stress` creates and `npm run measure` reads. */
export const STRESS_USER = { email: 'participant_stress@example.test', password: DEMO_PASSWORD }
