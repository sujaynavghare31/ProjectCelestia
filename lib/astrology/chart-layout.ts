export function splitHouseBodies<T>(bodies: readonly T[]) {
  return {
    inline: [...bodies],
    overflow: [] as T[],
  };
}
