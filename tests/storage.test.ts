import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarJogo } from '../src/lib/game';
import {
  apagarJogo,
  carregarJogo,
  carregarMelhorPlacar,
  salvarJogo,
  salvarMelhorPlacar,
  validarSave,
} from '../src/lib/storage';

const CONFIG = { salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 };

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('validarSave', () => {
  it('aceita um save válido gerado pelo próprio jogo', () => {
    const state = criarJogo(CONFIG, 7);
    expect(validarSave({ versao: 1, salvoEm: new Date().toISOString(), state })).not.toBeNull();
  });

  it('rejeita dado que não é objeto, versão errada e estado ausente', () => {
    expect(validarSave(null)).toBeNull();
    expect(validarSave('texto')).toBeNull();
    expect(validarSave({ versao: 2, salvoEm: '', state: criarJogo(CONFIG, 7) })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '' })).toBeNull();
  });

  it('rejeita turno fora de 1–10, saldo negativo e baralho incompleto', () => {
    const base = criarJogo(CONFIG, 7);
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, turno: 0 } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, turno: 11 } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, saldoCentavos: -1 } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, deck: ['a', 'b'] } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, buckets: { ...base.buckets, janeiro: -5 } } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, config: { ...base.config, mesesTrabalhados: 13 } } })).toBeNull();
  });

  it('rejeita fase desconhecida e pontos não-inteiros', () => {
    const base = criarJogo(CONFIG, 7);
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, fase: 'meio' } })).toBeNull();
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, pontos: 12.5 } })).toBeNull();
  });
});

describe('salvarJogo / carregarJogo', () => {
  it('salva e carrega o mesmo estado (round-trip)', () => {
    const state = criarJogo(CONFIG, 7);
    salvarJogo(state);
    const carregado = carregarJogo();
    expect(carregado).not.toBeNull();
    expect(carregado?.turno).toBe(1);
    expect(carregado?.saldoCentavos).toBe(state.saldoCentavos);
    expect(carregado?.deck).toEqual(state.deck);
  });

  it('JSON inválido no localStorage devolve null sem quebrar', () => {
    window.localStorage.setItem('decimo-terceiro:jogo:v1', '{json quebrado');
    expect(carregarJogo()).toBeNull();
  });

  it('falha de escrita (cota cheia) não quebra o jogo', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    expect(() => salvarJogo(criarJogo(CONFIG, 7))).not.toThrow();
    expect(() => salvarMelhorPlacar(500)).not.toThrow();
  });

  it('apagarJogo remove o save', () => {
    salvarJogo(criarJogo(CONFIG, 7));
    expect(carregarJogo()).not.toBeNull();
    apagarJogo();
    expect(carregarJogo()).toBeNull();
  });
});

describe('melhor placar', () => {
  it('só guarda o maior placar e valida a faixa 0–1000', () => {
    expect(carregarMelhorPlacar()).toBeNull();
    salvarMelhorPlacar(400);
    expect(carregarMelhorPlacar()).toBe(400);
    salvarMelhorPlacar(300);
    expect(carregarMelhorPlacar()).toBe(400);
    salvarMelhorPlacar(900);
    expect(carregarMelhorPlacar()).toBe(900);
    window.localStorage.setItem('decimo-terceiro:melhor-placar:v1', '99999');
    expect(carregarMelhorPlacar()).toBeNull();
    window.localStorage.setItem('decimo-terceiro:melhor-placar:v1', 'abc');
    expect(carregarMelhorPlacar()).toBeNull();
  });
});

describe('validarSave — itens do histórico (auditoria quíntupla 15/12)', () => {
  it('rejeita historico com item null ou malformado sem quebrar', () => {
    const base = criarJogo(CONFIG, 7);
    expect(validarSave({ versao: 1, salvoEm: '', state: { ...base, historico: [null] } })).toBeNull();
    expect(
      validarSave({
        versao: 1, salvoEm: '',
        state: { ...base, historico: [{ turno: 99, eventoId: 'x', correta: true, pontosEvento: 1 }] },
      }),
    ).toBeNull();
    expect(
      validarSave({
        versao: 1, salvoEm: '',
        state: { ...base, historico: Array(11).fill({ turno: 1, eventoId: 'x', correta: true, pontosEvento: 1 }) },
      }),
    ).toBeNull();
  });
});
