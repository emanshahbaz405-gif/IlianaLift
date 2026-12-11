// Vitest global matcher compatibility for the existing Floot snapshot specs.
expect.extend({
  toBeTrue(received) {
    return {
      pass: received === true,
      message: () => `expected ${String(received)} to be true`,
    };
  },
});
