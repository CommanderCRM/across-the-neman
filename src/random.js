// Independent Park–Miller streams. Changing the number of draws in one sector
// must not affect later sectors or textures created on the main thread.
export function seededRandom(seed) {
  const modulus = 2147483647;
  return () => {
    seed = (seed * 16807) % modulus;
    return seed / modulus;
  };
}
