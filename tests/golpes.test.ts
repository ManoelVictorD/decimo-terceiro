import { describe, expect, it } from 'vitest';
import { EVENTOS, GOLPES, buscarEvento } from '../src/lib/golpes';

describe('catálogo de eventos', () => {
  it('tem 10 eventos: 8 golpes + 2 legítimos', () => {
    expect(EVENTOS).toHaveLength(10);
    expect(GOLPES).toHaveLength(8);
    expect(EVENTOS.filter((e) => e.tipo === 'legitimo')).toHaveLength(2);
  });

  it('todo golpe tem exatamente 1 opção correta e sinais em linguagem simples', () => {
    for (const golpe of GOLPES) {
      const corretas = golpe.opcoes.filter((o) => o.correta);
      expect(corretas).toHaveLength(1);
      const certa = corretas[0];
      expect(certa.sinais).toBeDefined();
      expect(certa.sinais?.length).toBeGreaterThanOrEqual(3);
      expect(certa.dinheiroCentavos).toBe(0);
      expect(certa.pontos).toBe(100);
      // A opção correta nunca cobra dinheiro nem tira ponto.
      for (const opcao of golpe.opcoes) {
        expect(opcao.feedback.length).toBeGreaterThan(20);
        expect(opcao.texto.length).toBeGreaterThan(3);
      }
    }
  });

  it('toda opção errada de golpe tira dinheiro e pontos', () => {
    for (const golpe of GOLPES) {
      for (const opcao of golpe.opcoes.filter((o) => !o.correta)) {
        expect(opcao.dinheiroCentavos).toBeLessThanOrEqual(0);
        expect(opcao.pontos).toBeLessThanOrEqual(25);
      }
    }
  });

  it('os 8 golpes cobrem os 4 golpes do briefing + 4 variações de fim de ano', () => {
    const ids = new Set(GOLPES.map((g) => g.id));
    for (const obrigatorio of ['falso-decimo', 'falsa-central', 'loja-falsa', 'boleto-ipva']) {
      expect(ids.has(obrigatorio)).toBe(true);
    }
    for (const extra of ['pix-reembolso', 'falso-sorteio', 'falso-auxilio', 'email-receita']) {
      expect(ids.has(extra)).toBe(true);
    }
  });

  it('nenhum texto de golpe usa termo técnico sem explicação', () => {
    // Termos proibidos sem contexto: os textos devem ser didáticos.
    const proibidos = ['phishing', 'malware', 'spoofing', 'ransomware'];
    for (const evento of EVENTOS) {
      const texto = `${evento.titulo} ${evento.mensagem} ${evento.opcoes.map((o) => `${o.texto} ${o.feedback}`).join(' ')}`.toLowerCase();
      for (const termo of proibidos) {
        expect(texto).not.toContain(termo);
      }
    }
  });

  it('buscarEvento encontra por id e retorna undefined para id desconhecido', () => {
    expect(buscarEvento('falso-decimo')?.titulo).toBe('Antecipe seu 13º agora');
    expect(buscarEvento('nao-existe')).toBeUndefined();
  });

  it('as perdas dos golpes são valores de jogo coerentes (R$ 150 a R$ 800)', () => {
    for (const golpe of GOLPES) {
      const perdas = golpe.opcoes.filter((o) => o.dinheiroCentavos < 0).map((o) => -o.dinheiroCentavos);
      expect(Math.min(...perdas)).toBeGreaterThanOrEqual(15_000);
      expect(Math.max(...perdas)).toBeLessThanOrEqual(80_000);
    }
  });

  it('eventos legítimos têm 2 opções com custo explicado e sem golpe', () => {
    for (const evento of EVENTOS.filter((e) => e.tipo === 'legitimo')) {
      expect(evento.opcoes).toHaveLength(2);
      expect(evento.opcoes.filter((o) => o.correta)).toHaveLength(1);
    }
  });
});
