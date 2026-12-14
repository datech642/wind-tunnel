export const AIR_DENSITY = 1.225;

export function dynamicPressure(rho: number, speed: number): number {
  return 0.5 * rho * speed * speed;
}

export function projectedArea(length: number, width: number, height: number, yawDeg: number): number {
  const yaw = (yawDeg * Math.PI) / 180;
  return height * (width * Math.abs(Math.cos(yaw)) + length * Math.abs(Math.sin(yaw)));
}

export function dragForce(cd: number, rho: number, speed: number, area: number): number {
  return cd * dynamicPressure(rho, speed) * area;
}

export function dragPower(force: number, speed: number): number {
  return force * speed;
}
