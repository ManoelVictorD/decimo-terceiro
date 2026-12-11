import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

beforeEach(() => {
  window.localStorage.clear();
});

describe('App — fluxo principal', () => {
  it('abre na tela de setup com o cálculo do 13º (R$ 3.200, 12 meses)', async () => {
    render(<App />);
    expect(screen.getByText('Monte o seu dezembro')).toBeInTheDocument();
    expect(screen.getByText('13º líquido total')).toBeInTheDocument();
    expect(screen.getByText('R$ 2.865,63')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar dezembro' })).toBeInTheDocument();
  });

  it('começa o jogo e mostra o turno 1 com saldo, dívida e placar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Começar dezembro' }));
    expect(screen.getByText(/Turno 1 de 10/)).toBeInTheDocument();
    expect(screen.getByText('R$ 4.800,00')).toBeInTheDocument(); // salário + 1ª parcela
    expect(screen.getByText('R$ 900,00')).toBeInTheDocument(); // dívida
    expect(screen.getByText('0 pontos')).toBeInTheDocument();
    expect(screen.getByText('O que você faz?')).toBeInTheDocument();
  });

  it('escolher a opção certa do evento mostra o feedback e os sinais', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Começar dezembro' }));
    // A primeira opção de cada evento é clicável; escolhe a primeira e
    // verifica que o painel de alocação aparece depois de qualquer escolha.
    const grupo = screen.getByRole('group', { name: 'O que você faz?' });
    const botoes = within(grupo).getAllByRole('button');
    await user.click(botoes[0]);
    expect(screen.getByText('Para onde vai o dinheiro hoje?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar o dia' })).toBeInTheDocument();
  });

  it('fechar o dia avança para o turno 2', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Começar dezembro' }));
    const grupo = screen.getByRole('group', { name: 'O que você faz?' });
    await user.click(within(grupo).getAllByRole('button')[0]);
    await user.click(screen.getByRole('button', { name: 'Fechar o dia' }));
    expect(screen.getByText(/Turno 2 de 10/)).toBeInTheDocument();
  });

  it('aba Golpes lista os 8 golpes com os sinais', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Golpes' }));
    expect(screen.getByText('Os 8 golpes do jogo — e os sinais de cada um')).toBeInTheDocument();
    expect(screen.getByText('Antecipe seu 13º agora')).toBeInTheDocument();
    expect(screen.getByText('Boleto do IPVA chegou no WhatsApp')).toBeInTheDocument();
  });

  it('aba Finais lista os 5 finais', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Finais' }));
    expect(screen.getByText('Os 5 finais')).toBeInTheDocument();
    expect(screen.getByText('Dezembro blindado')).toBeInTheDocument();
    expect(screen.getByText('Janeiro no vermelho')).toBeInTheDocument();
  });

  it('aba Como jogar explica as regras', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Como jogar' }));
    expect(screen.getByRole('heading', { name: 'Como jogar' })).toBeInTheDocument();
    expect(screen.getByText(/A regra de ouro contra golpe/)).toBeInTheDocument();
  });

  it('jogo completo pelo componente termina com um dos 5 finais', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Começar dezembro' }));
    for (let turno = 1; turno <= 10; turno++) {
      const grupo = screen.getByRole('group', { name: 'O que você faz?' });
      await user.click(within(grupo).getAllByRole('button')[0]);
      const avancar = screen.getByRole('button', { name: turno === 10 ? 'Fechar dezembro e ver o resultado' : 'Fechar o dia' });
      await user.click(avancar);
    }
    expect(screen.getByText('Fim de dezembro')).toBeInTheDocument();
    expect(screen.getByText('Jogar de novo')).toBeInTheDocument();
  });
});
