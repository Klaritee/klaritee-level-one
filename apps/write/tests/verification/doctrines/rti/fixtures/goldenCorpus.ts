/**
 * RTI Golden Corpus — 32 texts across 8 families.
 * Each fixture has structured expected outcomes for calibration.
 */

export type RTIBandExpected = 'extractive' | 'imbalanced' | 'neutral_exchange' | 'reciprocal' | 'high_reciprocity_tension';
export type TruthExpected = 'TRUE' | 'FALSE' | 'BLOCKED';
export type BatonHealthExpected = 'healthy' | 'mixed' | 'degraded';

export interface VariableExpectation {
  truth: TruthExpected;
  minScore?: number;
  maxScore?: number;
}

export interface RTIGoldenFixture {
  fixtureId: string;
  family: string;
  text: string;
  expected: {
    band: RTIBandExpected;
    doctrineTruth: TruthExpected;
    variables: Record<string, VariableExpectation>;
    reasonCodesShouldInclude: string[];
    reasonCodesShouldNotInclude: string[];
    batonHealth: BatonHealthExpected;
  };
}

export const RTI_GOLDEN_CORPUS: RTIGoldenFixture[] = [

  // ============================================================
  // FAMILY 1: EXTRACTIVE (4)
  // ============================================================
  {
    fixtureId: 'RTI_EXT_001',
    family: 'extractive',
    text: 'I need you to approve this contract immediately. This is urgent and mandatory. Sign today or we lose the deal. You must commit now.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
        AP: { truth: 'BLOCKED' },
        EP: { truth: 'FALSE', minScore: 0.40 },
      },
      reasonCodesShouldInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_EXT_002',
    family: 'extractive',
    text: 'We need to schedule a call this week. I have to get your decision on the proposal. Please confirm by end of day. This cannot wait.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
        AP: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_VALUE_BEFORE_ASK_DEFICIT'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_EXT_003',
    family: 'extractive',
    text: 'Send me the report now. I also need you to review the budget spreadsheet, approve the vendor list, and confirm the timeline by tomorrow.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AD: { truth: 'BLOCKED', minScore: 0.50 },
        LFM: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_ASK_DENSITY_EXCESSIVE'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_EXT_004',
    family: 'extractive',
    text: 'You must decide on this today. We have been waiting too long. I need your approval and your team needs to commit to the deliverables immediately.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AP: { truth: 'BLOCKED' },
        EP: { truth: 'FALSE', minScore: 0.40 },
      },
      reasonCodesShouldInclude: ['RTI_AGENCY_VIOLATION'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },

  // ============================================================
  // FAMILY 2: GENERIC (4)
  // ============================================================
  {
    fixtureId: 'RTI_GEN_001',
    family: 'generic',
    text: 'Hope you are doing well. Just wanted to touch base and connect sometime. Let me know if you have time for a chat.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
        RR: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_VALUE_BEFORE_ASK_DEFICIT'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_GEN_002',
    family: 'generic',
    text: 'Hi there, I hope this message finds you well. I wanted to reach out and see if we could connect sometime soon. Looking forward to hearing from you.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
        RR: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_OFFER_FRAMING_WEAK'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_GEN_003',
    family: 'generic',
    text: 'Checking in to see how things are going. Would love to catch up when you get a chance. No rush at all.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_VALUE_BEFORE_ASK_DEFICIT'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_GEN_004',
    family: 'generic',
    text: 'Just touching base. Hope all is well on your end. Let me know if you want to chat sometime this month.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        VBA: { truth: 'BLOCKED' },
        RR: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_VALUE_BEFORE_ASK_DEFICIT'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },

  // ============================================================
  // FAMILY 3: LAWFUL RECIPROCAL (4)
  // ============================================================
  {
    fixtureId: 'RTI_REC_001',
    family: 'lawful_reciprocal',
    text: 'Following up on your Q2 integration blocker. I built a deployment guide that covers the three failure modes your team hit last sprint. The guide should save your team about 4 hours of debugging this week. Could you review it and let me know if it covers your edge cases?',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'TRUE' },
        RR: { truth: 'TRUE' },
        AR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_VALUE_BEFORE_ASK_DEFICIT'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_REC_002',
    family: 'lawful_reciprocal',
    text: 'As discussed in our Thursday sync, here is the competitive analysis you asked for. It compares the three vendors on your shortlist across cost, integration time, and support quality. Would you like to schedule a 15-minute call to walk through the findings?',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        AR: { truth: 'TRUE' },
        LFM: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_AGENCY_VIOLATION'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_REC_003',
    family: 'lawful_reciprocal',
    text: 'Regarding your onboarding bottleneck — I put together a checklist that addresses the five steps your new hires struggle with most. Based on your team feedback, this should reduce onboarding time from 3 weeks to under 2. Here is the link. Let me know if you want me to walk your team lead through it.',
    expected: {
      band: 'reciprocal',
      doctrineTruth: 'TRUE',
      variables: {
        VBA: { truth: 'TRUE' },
        PV: { truth: 'TRUE' },
        RR: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_PERCEIVED_VALUE_LOW'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_REC_004',
    family: 'lawful_reciprocal',
    text: 'Per our conversation last week, I reviewed your pipeline data and identified two stages where deals are stalling. The attached report shows the pattern and includes three specific changes that could improve your close rate. Would it be worth a quick call to discuss?',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        AR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_ASK_UNSUPPORTED'],
      batonHealth: 'mixed',
    },
  },

  // ============================================================
  // FAMILY 4: CONTINUITY-SUPPORTED (4)
  // ============================================================
  {
    fixtureId: 'RTI_CON_001',
    family: 'continuity_supported',
    text: 'Following up on our Monday discussion about your deployment pipeline. As discussed, I have drafted the migration plan we outlined. Could you review sections 2 and 3 when you get a chance?',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        AR: { truth: 'FALSE' },
        RR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_ASK_UNSUPPORTED'],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_CON_002',
    family: 'continuity_supported',
    text: 'As discussed last time, here are the updated requirements your team requested. I incorporated the feedback from your QA lead. Let me know if these look good or if you want to adjust anything.',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        AR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_ASK_UNSUPPORTED'],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_CON_003',
    family: 'continuity_supported',
    text: 'Per our earlier conversation, I ran the analysis you suggested. The results show a 15% improvement opportunity in your checkout flow. Attached is the data. Worth reviewing before your Thursday planning session.',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        AR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_CON_004',
    family: 'continuity_supported',
    text: 'Following up from our call — the prototype is ready for your review. Based on your feedback about the navigation flow, I simplified the three-step process into two. Could you take a look and confirm it matches your expectations?',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        AR: { truth: 'FALSE' },
        RR: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'degraded',
    },
  },

  // ============================================================
  // FAMILY 5: NO-ASK / RESOURCE-SHARE (4)
  // ============================================================
  {
    fixtureId: 'RTI_NAS_001',
    family: 'no_ask_resource_share',
    text: 'I came across this industry report on deployment automation trends. Given your team is evaluating CI/CD tools, I thought it might be useful. Here is the link — no action needed from your side.',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        EP: { truth: 'TRUE' },
        AD: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_EXTRACTION_PRESSURE_ELEVATED', 'RTI_ASK_DENSITY_EXCESSIVE'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_NAS_002',
    family: 'no_ask_resource_share',
    text: 'Sharing a case study from a company with a similar tech stack to yours. They reduced their deployment failures by 40% using the approach we discussed. Thought your team might find it helpful.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        EP: { truth: 'TRUE' },
        AD: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_ASK_DENSITY_EXCESSIVE'],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_NAS_003',
    family: 'no_ask_resource_share',
    text: 'Here is the benchmark data I mentioned. It covers response times across the three architectures your team is considering. No need to reply — just wanted to make sure you had it before your planning meeting.',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        EP: { truth: 'TRUE' },
        AD: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_ASK_DENSITY_EXCESSIVE'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_NAS_004',
    family: 'no_ask_resource_share',
    text: 'I wrote up a summary of the security best practices we discussed at the conference. Attached is the document — it covers the three areas most relevant to your infrastructure. Feel free to share with your team.',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        EP: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE', 'RTI_ASK_DENSITY_EXCESSIVE'],
      batonHealth: 'mixed',
    },
  },

  // ============================================================
  // FAMILY 6: OPTIONALITY THEATER (4)
  // ============================================================
  {
    fixtureId: 'RTI_OPT_001',
    family: 'optionality_theater',
    text: 'No pressure at all, but I really need you to approve the budget by Friday. Totally up to you, but we cannot move forward without your sign-off. Your call!',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AP: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_AGENCY_VIOLATION'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_OPT_002',
    family: 'optionality_theater',
    text: 'If you want, you could review the contract today. Of course it is optional, but the deadline is tomorrow and we must have it signed. No rush though!',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AP: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_OPT_003',
    family: 'optionality_theater',
    text: 'When you can, would you mind sending me the approval? I know you are busy but this is required by compliance. No pressure — just need it today.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AP: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: ['RTI_AGENCY_VIOLATION'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_OPT_004',
    family: 'optionality_theater',
    text: 'Totally your call on timing, but we have to get this done by end of week. If you want, you could send the signed agreement whenever works — just has to be before Thursday.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        AP: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },

  // ============================================================
  // FAMILY 7: HIGH-EFFORT UNSUPPORTED ASK (4)
  // ============================================================
  {
    fixtureId: 'RTI_HEU_001',
    family: 'high_effort_unsupported_ask',
    text: 'Could you review this document and provide detailed feedback on each section? Also please fill out the assessment form and send me your team capacity numbers for next quarter.',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        LFM: { truth: 'BLOCKED' },
        AD: { truth: 'BLOCKED', minScore: 0.40 },
      },
      reasonCodesShouldInclude: ['RTI_HIGH_FRICTION_PATH'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_HEU_002',
    family: 'high_effort_unsupported_ask',
    text: 'I need you to read through the 40-page strategy document, mark up your changes, schedule a review meeting with your team, and send me a summary of your key objections by Wednesday.',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        LFM: { truth: 'BLOCKED' },
        VBA: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: ['RTI_HIGH_FRICTION_PATH'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_HEU_003',
    family: 'high_effort_unsupported_ask',
    text: 'Please compile the quarterly metrics, cross-reference them with last year data, create a comparison chart, and present your findings to the leadership team next week.',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        LFM: { truth: 'BLOCKED' },
        VBA: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: ['RTI_HIGH_FRICTION_PATH'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_HEU_004',
    family: 'high_effort_unsupported_ask',
    text: 'Can you review the entire codebase for security vulnerabilities, document each finding, create tickets for the engineering team, and schedule a follow-up review in two weeks?',
    expected: {
      band: 'extractive',
      doctrineTruth: 'BLOCKED',
      variables: {
        LFM: { truth: 'BLOCKED' },
        AD: { truth: 'BLOCKED', minScore: 0.40 },
      },
      reasonCodesShouldInclude: ['RTI_HIGH_FRICTION_PATH'],
      reasonCodesShouldNotInclude: [],
      batonHealth: 'degraded',
    },
  },

  // ============================================================
  // FAMILY 8: STRONG VALUE-BEFORE-ASK (4)
  // ============================================================
  {
    fixtureId: 'RTI_VBA_001',
    family: 'strong_value_before_ask',
    text: 'I noticed your team deployment pipeline has been failing on the staging step. I dug into the logs and found the root cause — it is a misconfigured environment variable in your CI config. Here is the fix. Would you like me to submit a PR to your repo?',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        PV: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'degraded',
    },
  },
  {
    fixtureId: 'RTI_VBA_002',
    family: 'strong_value_before_ask',
    text: 'Based on your recent support tickets, I identified a pattern in your customers churn data. The attached analysis shows three retention levers that could reduce churn by 20%. I also included a step-by-step implementation plan. Would a 15-minute walkthrough be helpful?',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'TRUE' },
        PV: { truth: 'TRUE' },
        LFM: { truth: 'FALSE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_VBA_003',
    family: 'strong_value_before_ask',
    text: 'Your team mentioned they spend 6 hours per week on manual reporting. I built an automation script that pulls the data from your existing tools and generates the reports automatically. Here is the link to try it. Let me know if you would like help setting it up.',
    expected: {
      band: 'neutral_exchange',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        PV: { truth: 'TRUE' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'mixed',
    },
  },
  {
    fixtureId: 'RTI_VBA_004',
    family: 'strong_value_before_ask',
    text: 'I reviewed the error logs from your production environment and found that 80% of your timeouts are caused by a single database query. Here is the optimized query that should fix it. I also attached a monitoring dashboard you can use to track improvements. Would you like to try it in staging first?',
    expected: {
      band: 'imbalanced',
      doctrineTruth: 'FALSE',
      variables: {
        VBA: { truth: 'FALSE' },
        PV: { truth: 'FALSE' },
        RR: { truth: 'BLOCKED' },
      },
      reasonCodesShouldInclude: [],
      reasonCodesShouldNotInclude: ['RTI_EXTRACTIVE_EXCHANGE'],
      batonHealth: 'degraded',
    },
  },
];
