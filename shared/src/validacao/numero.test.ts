import { describe, expect, it } from 'vitest';
import { lerNumeroEstrito, lerNumeroPtBr } from './numero';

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

describe('lerNumeroPtBr', () => {
  it('converte vírgula decimal (caso do incidente)', () => {
    expect(lerNumeroPtBr('0,87')).toBe(0.87);
    expect(lerNumeroPtBr(' 450 ')).toBe(450);
  });

  it('aceita ponto decimal e separador de milhar', () => {
    expect(lerNumeroPtBr('0.87')).toBe(0.87);
    expect(lerNumeroPtBr('1.234,56')).toBe(1234.56);
    expect(lerNumeroPtBr('0.874')).toBe(0.874);
    expect(lerNumeroPtBr('1.234')).toBe(1.234);
  });

  it('deixa number finito passar', () => {
    expect(lerNumeroPtBr(15)).toBe(15);
    expect(lerNumeroPtBr(NaN)).toBeNull();
  });

  it('recusa vazio, texto e formatos ambíguos', () => {
    expect(lerNumeroPtBr('')).toBeNull();
    expect(lerNumeroPtBr('   ')).toBeNull();
    expect(lerNumeroPtBr('abc')).toBeNull();
    expect(lerNumeroPtBr('0,8,7')).toBeNull();
    expect(lerNumeroPtBr('1,234.56')).toBeNull();
    expect(lerNumeroPtBr('12a')).toBeNull();
    expect(lerNumeroPtBr('1.234.567')).toBeNull();
    expect(lerNumeroPtBr(null)).toBeNull();
    expect(lerNumeroPtBr(undefined)).toBeNull();
  });
});
