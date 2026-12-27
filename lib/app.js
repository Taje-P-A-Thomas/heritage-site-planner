export const APP = {
  id: 'heritage-simulator',
  name: 'Heritage Site Planner',
  icon: '🏛️',
  tagline: 'Visitor tiers vs preservation overhead',
  headline: 'Balance visitor revenue against the cost of keeping a heritage site standing.',
  lede:
    'Model fictional heritage sites inspired by Jamaican great houses and the archaeology ' +
    'of Port Royal and Pompeii. Set visitor tiers and seasons, cap daily entry, earmark ' +
    "a preservation fund, and see revenue, crowding and the site's physical condition " +
    'over five years. Log actual visits to compare with the plan.',
  features: [
    'Sites with seasons, carrying capacity and fragility',
    'Visitor tiers in JMD and USD with secondary spend and wear',
    'Scenarios: price changes, timed-entry caps, preservation fund %',
    'Five-year condition score, crowding days and turned-away visitors',
    'Monthly actuals vs the baseline plan',
  ],
  brand: '#92400e',
  brand2: '#78350f',
  soft: '#fdf6ec',
  disclaimer:
    'Concept app. Sites are fictional composites inspired by real places; all visitor numbers, prices and costs are invented for illustration.',
  nav: [
    { href: '/', label: 'Sites' },
    { href: '/scenarios', label: 'Scenarios' },
    { href: '/actuals', label: 'Actual visits' },
  ],
};
