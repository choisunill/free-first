// The GenRank.com questions each situation reads. Every slug is a question people ask right before paying.
export const QUESTIONS = {
  appliance: ['home-appliances-major-best-refrigerator', 'home-appliances-major-best-washing-machine', 'home-appliances-major-best-kimchi-refrigerator', 'electronics-tvs-best-general-2', 'home-appliances-major-transactional-air-conditioner', 'logistics-moving-transactional-small-moving', 'logistics-moving-transactional-packing-moving', 'logistics-moving-best-packing-moving', 'logistics-moving-best-packing-moving-3'],
  tools: ['home-tools-best-cordless-drill', 'home-tools-best-cordless-drill-3', 'power-tools-home-use-ko', 'budget-friendly-tools-diy-projects-ko', 'tool-kits-beginner-diyers-ko', 'home-tools-transactional-hand-tools'],
  pump: ['baby-feeding-best-breast-pump', 'breast-pumps-working-mothers-ko'],
  baby: ['baby-strollers-best-car-seats-2', 'baby-strollers-best-car-seats', 'baby-nursery-best-baby-crib-2', 'baby-strollers-best-strollers'],
  lawyer: ['legal-best-general-2', 'legal-realestate-best-general', 'legal-criminal-best-fraud-financial', 'legal-personal-injury-transactional-legal-fees'],
  tax: ['professional-accounting-best-capital-gains-tax', 'professional-accounting-best-inheritance-tax', 'professional-accounting-best-general', 'finance-tax-best-general-3'],
  patent: ['professional-patent-best-general-2', 'professional-patent-best-general-3', 'professional-patent-best-general-4'],
  dementia: ['care-senior-best-dementia', 'care-homecare-best-dementia-care'],
  estate: ['legal-estate-best-renunciation', 'legal-estate-best-general', 'legal-estate-best-asset-division', 'legal-estate-best-forced-share'],
  fired: ['labor-lawyers-unfair-dismissal-cases-ko', 'professional-labor-best-general-6'],
  wages: ['legal-labor-best-unpaid-wages'],
  debt: ['legal-bankruptcy-best-general', 'legal-bankruptcy-best-general-2', 'legal-bankruptcy-best-general-3'],
  mind: ['health-mental-best-depression-anxiety', 'health-mental-best-online-counseling'],
  suit: ['fashion-suits-best-general-5'],
  wedding: ['wedding-venues-offer-value-money-ko', 'events-wedding-best-outdoor-wedding'],
  refund: ['finance-tax-best-general'],
  lecture: ['education-online-best-general', 'education-best-general-2'],
};
export const SLUGS = Object.values(QUESTIONS).flat();
