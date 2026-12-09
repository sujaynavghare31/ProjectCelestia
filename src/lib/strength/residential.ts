export type BhavaFrame = { madhya: number[]; sandhi: number[] };

export type ResidentialResult = {
  body: string;
  longitude: number;
  bhava: number;
  madhya: number;
  sandhiSide: "start" | "end";
  distanceFromMadhya: number;
  halfSpan: number;
  rupa: number;
  percent: number;
  label: "Full" | "Strong" | "Medium" | "Weak" | "Sandhi";
  straddles?: [number, number];
};

export function norm360(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function forwardArc(start: number, end: number): number {
  return norm360(end - start);
}

export function sripatiFrame(ascendant: number, mc: number): BhavaFrame {
  const asc = norm360(ascendant);
  const ic = norm360(mc + 180);
  const desc = norm360(asc + 180);
  const midheaven = norm360(mc);
  const anchor = [asc, ic, desc, midheaven];
  const madhya: number[] = [];
  for (let quadrant = 0; quadrant < 4; quadrant += 1) {
    const start = anchor[quadrant];
    const end = anchor[(quadrant + 1) % 4];
    const span = forwardArc(start, end);
    madhya.push(norm360(start), norm360(start + span / 3), norm360(start + (span * 2) / 3));
  }
  const sandhi = madhya.map((current, index) => {
    const next = madhya[(index + 1) % 12];
    return norm360(current + forwardArc(current, next) / 2);
  });
  return { madhya, sandhi };
}

export function frameFromCusps(cusps: number[], kind: "madhya" | "start"): BhavaFrame {
  if (cusps.length !== 12 || cusps.some((value) => !Number.isFinite(value))) {
    throw new Error("Exactly 12 finite cusps are required.");
  }
  if (kind === "madhya") {
    const madhya = cusps.map(norm360);
    const sandhi = madhya.map((current, index) => norm360(current + forwardArc(current, madhya[(index + 1) % 12]) / 2));
    return { madhya, sandhi };
  }
  const sandhi = cusps.map(norm360);
  const madhya = sandhi.map((current, index) => norm360(current + forwardArc(current, sandhi[(index + 1) % 12]) / 2));
  return { madhya, sandhi };
}

export function chalitBhava(longitude: number, frame: BhavaFrame): number {
  if (frame.sandhi.length !== 12) throw new Error("A bhava frame requires twelve sandhis.");
  const value = norm360(longitude);
  for (let i = 0; i < 12; i += 1) {
    const start = norm360(frame.sandhi[i]);
    const end = norm360(frame.sandhi[(i + 1) % 12]);
    if (forwardArc(start, value) < forwardArc(start, end)) return i + 1;
  }
  return 1;
}

export function residentialStrength(longitude: number, frame: BhavaFrame, body = "Body"): ResidentialResult {
  if (frame.madhya.length !== 12 || frame.sandhi.length !== 12) {
    throw new Error("A bhava frame requires twelve madhyas and twelve sandhis.");
  }
  const value = norm360(longitude);
  const bhava = chalitBhava(value, frame);
  const index = bhava - 1;
  const madhya = norm360(frame.madhya[index]);
  const start = norm360(frame.sandhi[index]);
  const end = norm360(frame.sandhi[(index + 1) % 12]);
  const fromStart = forwardArc(start, value);
  const fromMadhyaStart = forwardArc(start, madhya);
  const afterMadhya = forwardArc(madhya, value);
  const sandhiDistance = Math.min(forwardArc(value, start), forwardArc(end, value));
  const atMadhya = forwardArc(madhya, value) < 1e-9 || forwardArc(value, madhya) < 1e-9;
  const atSandhi = forwardArc(start, value) < 1e-9 || forwardArc(value, end) < 1e-9;

  let side: "start" | "end";
  let distance: number;
  let halfSpan: number;
  if (forwardArc(madhya, value) <= 180) {
    side = "end";
    distance = afterMadhya;
    halfSpan = forwardArc(madhya, end);
  } else {
    side = "start";
    distance = forwardArc(value, madhya);
    halfSpan = forwardArc(start, madhya);
  }

  let rupa = halfSpan === 0 ? 0 : Math.max(0, Math.min(1, 1 - distance / halfSpan));
  let label: ResidentialResult["label"];
  if (atMadhya) {
    rupa = 1;
    label = "Full";
  } else if (atSandhi) {
    rupa = 0;
    label = "Sandhi";
  } else if (rupa >= 0.9) label = "Full";
  else if (rupa >= 0.6) label = "Strong";
  else if (rupa >= 0.3) label = "Medium";
  else if (rupa >= 0.1) label = "Weak";
  else label = "Sandhi";

  const result: ResidentialResult = {
    body,
    longitude: value,
    bhava,
    madhya,
    sandhiSide: side,
    distanceFromMadhya: Number(distance.toFixed(3)),
    halfSpan: Number(halfSpan.toFixed(3)),
    rupa: Number(rupa.toFixed(3)),
    percent: Number((rupa * 100).toFixed(1)),
    label,
  };
  if (label === "Sandhi") {
    const before = norm360(start);
    const after = norm360(end);
    result.straddles = [index === 0 ? 12 : index, ((index + 1) % 12) + 1];
  }
  return result;
}
