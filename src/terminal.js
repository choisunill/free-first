// The terminal's rules, kept free of the page so they can be tested.
export const step = (service, key) => service.ask?.[key] ? { ask: key } : { out: key };
