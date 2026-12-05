import { describe, expect, it } from 'vitest';
import { apenasDigitos, mascararDocumento, mascararTelefone } from './mascaras';

describe('apenasDigitos', () => {
  it('remove tudo que não é dígito', () => {
    expect(apenasDigitos('(85) 91234-5678')).toBe('85912345678');
    expect(apenasDigitos('529.982.247-25')).toBe('52998224725');
    expect(apenasDigitos('')).toBe('');
  });
});

describe('mascararTelefone', () => {
  it('formata fixo e celular completos', () => {
    expect(mascararTelefone('8532123456')).toBe('(85) 3212-3456');
    expect(mascararTelefone('85912345678')).toBe('(85) 91234-5678');
  });

  it('formata parcialmente enquanto o usuário digita', () => {
    expect(mascararTelefone('8')).toBe('(8');
    expect(mascararTelefone('859')).toBe('(85) 9');
    expect(mascararTelefone('859123')).toBe('(85) 9123');
  });

  it('aceita texto já mascarado e corta acima de 11 dígitos', () => {
    expect(mascararTelefone('(85) 91234-5678')).toBe('(85) 91234-5678');
    expect(mascararTelefone('859123456789999')).toBe('(85) 91234-5678');
  });
});

describe('mascararDocumento', () => {
  it('formata CPF e CNPJ completos', () => {
    expect(mascararDocumento('52998224725')).toBe('529.982.247-25');
    expect(mascararDocumento('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('usa o molde de CPF até 11 dígitos e o de CNPJ a partir do 12º', () => {
    expect(mascararDocumento('5299')).toBe('529.9');
    expect(mascararDocumento('112223330001')).toBe('11.222.333/0001');
  });

  it('corta acima de 14 dígitos', () => {
    expect(mascararDocumento('112223330001819999')).toBe('11.222.333/0001-81');
  });
});
