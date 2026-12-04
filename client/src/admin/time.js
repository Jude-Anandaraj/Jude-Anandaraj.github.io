/* "3 min ago" style relative times for the admin console */
export function timeAgo(date) {
  const s = Math.max(1, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  const steps = [
    [60, "s"],
    [60, "min"],
    [24, "h"],
    [7, "d"],
  ];
  let value = s;
  for (const [size, unit] of steps) {
    if (value < size) return `${value} ${unit} ago`;
    value = Math.round(value / size);
  }
  return new Date(date).toLocaleDateString();
}
