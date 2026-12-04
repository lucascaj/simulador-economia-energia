import { describe, expect, it } from 'vitest';
import { lerNumeroEstrito } from './numero';

describe('lerNumeroEstrito', () => {
  it('aceita números finitos', () => {
    expect(lerNumeroEstrito(0.87)).toBe(0.87);
    expect(lerNumeroEstrito(450)).toBe(450);
    expect(lerNumeroEstrito(0)).toBe(0);
    expect(lerNumeroEstrito(-1)).toBe(-1);
  });

  it('recusa texto, mesmo quando parece número', () => {
    expect(lerNumeroEstrito('0,87')).toBeNull();
    expect(lerNumeroEstrito('0.87')).toBeNull();
    expect(lerNumeroEstrito('450')).toBeNull();
  });

  it('recusa NaN, Infinity, null, undefined e booleano', () => {
    expect(lerNumeroEstrito(NaN)).toBeNull();
    expect(lerNumeroEstrito(Infinity)).toBeNull();
    expect(lerNumeroEstrito(-Infinity)).toBeNull();
    expect(lerNumeroEstrito(null)).toBeNull();
    expect(lerNumeroEstrito(undefined)).toBeNull();
    expect(lerNumeroEstrito(true)).toBeNull();
  });
});
