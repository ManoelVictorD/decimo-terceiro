import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

// Estados da UI (A95): carregando (skeleton no index.html enquanto o
// bundle não monta), vazio (nenhum jogo salvo, com próxima ação) e erro
// (save corrompido com recuperação). O exercício no navegador real fica
// em scripts/qa-visual.mjs (job qa-visual do CI).
beforeEach(() => { window.localStorage.clear(); });

describe('estados-ui', () => {
  it('carregando: skeleton com role=status e aria-busy no HTML inicial', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('data-estado="carregando"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Carregando o seu dezembro');
  });

  it('vazio: nenhum jogo salvo mostra a próxima ação', () => {
    render(<App />);
    expect(screen.getByText(/Nenhum jogo salvo neste aparelho ainda/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar dezembro' })).toBeInTheDocument();
  });

  it('erro: save corrompido avisa e a recuperação limpa o estado', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('decimo-terceiro:jogo:v1', '{corrompido');
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent('estava corrompido');
    await user.click(screen.getByRole('button', { name: /Apagar save corrompido/ }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText(/Nenhum jogo salvo neste aparelho ainda/)).toBeInTheDocument();
    expect(window.localStorage.getItem('decimo-terceiro:jogo:v1')).toBeNull();
  });
});
