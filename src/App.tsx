import { useEffect, useMemo, useState } from 'react';
import {
  avancarTurno,
  aplicarEscolha,
  contasDoMes,
  criarJogo,
  eventoDoTurno,
  tetoPresentesCentavos,
  validarAlocacao,
  BUCKETS_ZERADOS,
  FINAIS,
  JANEIRO_ITENS,
  JANEIRO_TOTAL_CENTAVOS,
  META_RESERVA_CENTAVOS,
  TOTAL_TURNOS,
  type Buckets,
  type GameState,
} from './lib/game';
import { calcularDecimoTerceiro, type DecimoEntrada } from './lib/decimo';
import { EVENTOS, GOLPES } from './lib/golpes';
import { formatarBRL, reaisParaCentavos } from './lib/format';
import {
  apagarJogo,
  carregarJogo,
  carregarMelhorPlacar,
  salvarJogo,
  salvarMelhorPlacar,
  saveCorrompido,
} from './lib/storage';

type Aba = 'jogar' | 'como-jogar' | 'golpes' | 'finais';

const ABAS: Array<{ id: Aba; rotulo: string }> = [
  { id: 'jogar', rotulo: 'Jogar' },
  { id: 'como-jogar', rotulo: 'Como jogar' },
  { id: 'golpes', rotulo: 'Golpes' },
  { id: 'finais', rotulo: 'Finais' },
];

const ROTULOS_BALDE: Array<{ chave: keyof Buckets; nome: string; descricao: string }> = [
  { chave: 'dividas', nome: 'Dívidas', descricao: 'Quitar o cartão: cada real aqui tira juros do mês que vem.' },
  { chave: 'janeiro', nome: 'Contas de janeiro', descricao: 'IPVA, IPTU e material escolar: R$ 1.850,00 no total.' },
  { chave: 'presentes', nome: 'Presentes', descricao: 'Teto sugerido: 10% do 13º. Presente bom é o que cabe no plano.' },
  { chave: 'reserva', nome: 'Reserva', descricao: 'O colchão para o imprevisto. Meta: R$ 500,00.' },
];

const DIAS_POR_TURNO: Array<[number, number]> = [
  [1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20],
];

function Barra({ valor, maximo, cor }: { valor: number; maximo: number; cor: string }) {
  const pct = maximo > 0 ? Math.min(100, Math.round((valor / maximo) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function App() {
  const [aba, setAba] = useState<Aba>('jogar');
  const [jogo, setJogo] = useState<GameState | null>(() => carregarJogo());
  const [salvoExiste, setSalvoExiste] = useState<boolean>(() => carregarJogo() !== null);
  const [melhorPlacar] = useState<number | null>(() => carregarMelhorPlacar());
  const [salarioReais, setSalarioReais] = useState(3200);
  const [meses, setMeses] = useState(12);
  const [dependentes, setDependentes] = useState(0);
  const [alocacao, setAlocacao] = useState<Buckets>({ ...BUCKETS_ZERADOS });
  const [erroAvanco, setErroAvanco] = useState<string | null>(null);
  const [corrompido, setCorrompido] = useState<boolean>(() => saveCorrompido());

  useEffect(() => {
    if (jogo) salvarJogo(jogo);
    if (jogo?.fase === 'fim' && jogo.final) {
      salvarMelhorPlacar(jogo.final.pontos);
    }
  }, [jogo]);

  // O melhor placar exibido é o maior entre o guardado e o do jogo atual
  // (sem setState dentro de efeito: o valor é derivado, não sincronizado).
  const melhorExibido =
    jogo?.fase === 'fim' && jogo.final
      ? Math.max(melhorPlacar ?? 0, jogo.final.pontos)
      : melhorPlacar;

  const decimoPrevia: DecimoEntrada = useMemo(
    () => ({ salarioMensalCentavos: reaisParaCentavos(salarioReais), mesesTrabalhados: meses, dependentes }),
    [salarioReais, meses, dependentes],
  );
  const previa = useMemo(() => {
    try {
      return calcularDecimoTerceiro(decimoPrevia);
    } catch {
      return null;
    }
  }, [decimoPrevia]);

  function comecar() {
    const novo = criarJogo(decimoPrevia);
    setJogo(novo);
    setSalvoExiste(true);
    setAlocacao({ ...BUCKETS_ZERADOS });
    setErroAvanco(null);
  }

  function recomeçar() {
    apagarJogo();
    setJogo(null);
    setSalvoExiste(false);
    setAlocacao({ ...BUCKETS_ZERADOS });
    setErroAvanco(null);
  }

  function escolher(opcaoId: string) {
    if (!jogo) return;
    setJogo(aplicarEscolha(jogo, opcaoId));
  }

  function avancar() {
    if (!jogo) return;
    const erro = validarAlocacao(jogo, alocacao);
    if (erro) {
      setErroAvanco(erro);
      return;
    }
    setErroAvanco(null);
    setJogo(avancarTurno(jogo, alocacao));
    setAlocacao({ ...BUCKETS_ZERADOS });
  }

  function ajustarBalde(chave: keyof Buckets, delta: number) {
    setAlocacao((atual) => {
      const proximo = Math.max(0, atual[chave] + delta);
      const totalOutros = (Object.entries(atual) as Array<[keyof Buckets, number]>)
        .filter(([k]) => k !== chave)
        .reduce((a, [, v]) => a + v, 0);
      const teto = jogo ? jogo.saldoCentavos - totalOutros : 0;
      return { ...atual, [chave]: Math.min(proximo, Math.max(0, teto)) };
    });
  }

  const totalAlocado = Object.values(alocacao).reduce((a, b) => a + b, 0);
  const evento = jogo && jogo.fase === 'jogando' ? eventoDoTurno(jogo) : null;
  const dias = jogo ? DIAS_POR_TURNO[jogo.turno - 1] : [1, 2];
  const ultimoTurno = jogo?.historico[jogo.historico.length - 1];

  return (
    <div className="min-h-screen bg-creme-50 text-stone-900">
      <header className="border-b-4 border-dourado-600 bg-floresta-900 text-creme-50">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-dourado-100">Jogo · dezembro · em pt-BR</p>
          <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">Décimo-Terceiro</h1>
          <p className="mt-2 max-w-2xl text-base text-floresta-100">
            O 13º caiu na conta e os golpes chegaram junto. Decida para onde vai cada real — e não deixe o
            golpe levar o seu dezembro.
          </p>
          {melhorExibido !== null && (
            <p className="mt-3 inline-block rounded-full bg-dourado-600 px-3 py-1 text-sm font-semibold text-white">
              Melhor placar: {melhorExibido} pontos
            </p>
          )}
        </div>
        <nav className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 pb-3" role="tablist" aria-label="Seções do jogo">
          {ABAS.map(({ id, rotulo }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`rounded-t-lg px-4 py-2 text-sm font-semibold ${
                aba === id ? 'bg-creme-50 text-floresta-900' : 'bg-floresta-800 text-floresta-100 hover:bg-floresta-700'
              }`}
            >
              {rotulo}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {corrompido && !jogo && (
          <div data-estado="erro" role="alert" className="mb-5 rounded-2xl border border-red-300 bg-red-50 p-5">
            <h2 className="font-display text-xl font-bold text-red-900">O jogo salvo neste aparelho estava corrompido</h2>
            <p className="mt-1 text-sm leading-relaxed text-red-900">
              Não foi possível recuperar o dezembro anterior — os dados gravados não passaram na validação.
              Nada foi enviado para lugar nenhum. Apague o save corrompido e monte um dezembro novo.
            </p>
            <button
              type="button"
              onClick={() => { apagarJogo(); setCorrompido(false); setSalvoExiste(false); }}
              className="mt-3 rounded-xl bg-red-800 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Apagar save corrompido e começar do zero
            </button>
          </div>
        )}
        {aba === 'jogar' && (
          <section aria-label="Jogo">
            {!jogo && (
              <Setup
                salarioReais={salarioReais}
                setSalarioReais={setSalarioReais}
                meses={meses}
                setMeses={setMeses}
                dependentes={dependentes}
                setDependentes={setDependentes}
                previa={previa}
                salvoExiste={salvoExiste}
                onComecar={comecar}
              />
            )}

            {jogo && jogo.fase === 'jogando' && evento && (
              <div className="space-y-5">
                <div className="grid gap-3 rounded-2xl border border-floresta-900/20 bg-white p-4 shadow-sm sm:grid-cols-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Turno {jogo.turno} de {TOTAL_TURNOS}</p>
                    <p className="text-lg font-bold text-floresta-900">Dias {dias[0]}–{dias[1]} de dezembro</p>
                    <Barra valor={jogo.turno} maximo={TOTAL_TURNOS} cor="bg-floresta-700" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Saldo na conta</p>
                    <p className="text-lg font-bold text-floresta-900">{formatarBRL(jogo.saldoCentavos)}</p>
                    <p className="text-xs text-stone-500">13º líquido: {formatarBRL(jogo.decimo.liquidoCentavos)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Dívida no cartão</p>
                    <p className="text-lg font-bold text-red-800">{formatarBRL(jogo.dividasCentavos)}</p>
                    <p className="text-xs text-stone-500">Juros de 5% por turno sobre o que restar</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Placar</p>
                    <p className="text-lg font-bold text-dourado-600">{jogo.pontos} pontos</p>
                    <p className="text-xs text-stone-500">
                      Golpes evitados: {jogo.golpesEvitados} · caídos: {jogo.golpesCaidos}
                    </p>
                  </div>
                </div>

                {ultimoTurno && (
                  <p className="rounded-xl border border-dourado-600/40 bg-dourado-100 px-4 py-2 text-sm text-stone-800">
                    Dia anterior: contas do mês de {formatarBRL(ultimoTurno.contasDoMesCentavos)}
                    {ultimoTurno.contasUsaramReserva ? ' — o saldo não cobriu e o mês tirou dinheiro dos seus baldes.' : ' pagas com o saldo.'}
                    {jogo.segundaParcelaRecebida && jogo.turno === TOTAL_TURNOS && ' A 2ª parcela do 13º caiu hoje (20 de dezembro).'}
                  </p>
                )}

                <article className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-dourado-600">{evento.canal}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-floresta-900">{evento.titulo}</h2>
                  <blockquote className="mt-3 rounded-xl bg-creme-50 p-4 text-base leading-relaxed text-stone-800">
                    {evento.mensagem}
                  </blockquote>

                  {!jogo.eventoResolvido && (
                    <div className="mt-4 space-y-2" role="group" aria-label="O que você faz?">
                      <p className="text-sm font-bold text-stone-700">O que você faz?</p>
                      {evento.opcoes.map((opcao) => (
                        <button
                          key={opcao.id}
                          type="button"
                          onClick={() => escolher(opcao.id)}
                          className="w-full rounded-xl border-2 border-floresta-900/20 bg-white px-4 py-3 text-left text-base font-medium text-stone-900 hover:border-floresta-700 hover:bg-floresta-50"
                        >
                          {opcao.texto}
                        </button>
                      ))}
                    </div>
                  )}

                  {jogo.eventoResolvido && jogo.escolhaAtual && (
                    <div className="mt-4 space-y-3">
                      <p className={`rounded-xl px-4 py-3 text-base ${jogo.escolhaAtual.correta ? 'bg-floresta-100 text-floresta-950' : 'bg-red-100 text-red-900'}`}>
                        {jogo.escolhaAtual.feedback}
                      </p>
                      {jogo.escolhaAtual.sinais.length > 0 && (
                        <div className="rounded-xl border border-dourado-600/40 bg-dourado-100 p-4">
                          <p className="font-bold text-stone-900">Os sinais, em linguagem simples:</p>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-800">
                            {jogo.escolhaAtual.sinais.map((sinal) => (
                              <li key={sinal}>{sinal}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </article>

                {jogo.eventoResolvido && (
                  <section className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm" aria-label="Para onde vai o dinheiro">
                    <h2 className="font-display text-xl font-bold text-floresta-900">Para onde vai o dinheiro hoje?</h2>
                    <p className="mt-1 text-sm text-stone-600">
                      Contas do mês: {formatarBRL(contasDoMes(jogo))} serão descontadas ao fechar o dia.
                      Saldo disponível: {formatarBRL(jogo.saldoCentavos)} · Alocado: {formatarBRL(totalAlocado)} ·
                      sobra na conta: {formatarBRL(jogo.saldoCentavos - totalAlocado)}.
                    </p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {ROTULOS_BALDE.map(({ chave, nome, descricao }) => (
                        <div key={chave} className="rounded-xl border border-stone-200 p-4">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="font-bold text-stone-900">{nome}</p>
                            <p className="text-sm text-stone-600">
                              guardado: {formatarBRL(jogo.buckets[chave])}
                            </p>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-stone-500">{descricao}</p>
                          {chave === 'janeiro' && (
                            <div className="mt-2">
                              <Barra valor={jogo.buckets.janeiro + alocacao.janeiro} maximo={JANEIRO_TOTAL_CENTAVOS} cor="bg-floresta-700" />
                              <p className="mt-1 text-xs text-stone-500">
                                {Math.round(((jogo.buckets.janeiro + alocacao.janeiro) / JANEIRO_TOTAL_CENTAVOS) * 100)}% das contas de janeiro
                              </p>
                            </div>
                          )}
                          {chave === 'reserva' && (
                            <div className="mt-2">
                              <Barra valor={jogo.buckets.reserva + alocacao.reserva} maximo={META_RESERVA_CENTAVOS} cor="bg-dourado-500" />
                              <p className="mt-1 text-xs text-stone-500">Meta da reserva: {formatarBRL(META_RESERVA_CENTAVOS)}</p>
                            </div>
                          )}
                          {chave === 'presentes' && (
                            <p className="mt-2 text-xs text-stone-500">Teto sugerido: {formatarBRL(tetoPresentesCentavos(jogo))}</p>
                          )}
                          <div className="mt-3 flex items-center gap-2">
                            <button type="button" aria-label={`Tirar R$ 10,00 de ${nome}`} onClick={() => ajustarBalde(chave, -1000)} className="rounded-lg border border-stone-300 px-3 py-1 text-sm font-bold hover:bg-stone-100">− R$ 10</button>
                            <span className="min-w-24 text-center font-bold text-floresta-900" aria-label={`Alocação de ${nome}`}>{formatarBRL(alocacao[chave])}</span>
                            <button type="button" aria-label={`Adicionar R$ 10,00 em ${nome}`} onClick={() => ajustarBalde(chave, 1000)} className="rounded-lg border border-stone-300 px-3 py-1 text-sm font-bold hover:bg-stone-100">+ R$ 10</button>
                            <button type="button" aria-label={`Adicionar R$ 100,00 em ${nome}`} onClick={() => ajustarBalde(chave, 10000)} className="rounded-lg border border-stone-300 px-3 py-1 text-sm font-bold hover:bg-stone-100">+ R$ 100</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {erroAvanco && <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-900" role="alert">{erroAvanco}</p>}
                    <button
                      type="button"
                      onClick={avancar}
                      className="mt-4 w-full rounded-xl bg-floresta-900 px-4 py-3 text-base font-bold text-creme-50 hover:bg-floresta-800"
                    >
                      {jogo.turno === TOTAL_TURNOS ? 'Fechar dezembro e ver o resultado' : 'Fechar o dia'}
                    </button>
                  </section>
                )}
              </div>
            )}

            {jogo && jogo.fase === 'fim' && jogo.final && (
              <Resultado final={jogo.final} jogo={jogo} onRecomecar={recomeçar} onVerGolpes={() => setAba('golpes')} />
            )}
          </section>
        )}

        {aba === 'como-jogar' && <ComoJogar />}
        {aba === 'golpes' && <Golpes />}
        {aba === 'finais' && <Finais />}
      </main>

      <footer className="border-t border-stone-200 py-6">
        <div className="mx-auto max-w-5xl px-4 text-sm leading-relaxed text-stone-600">
          <p>
            Décimo-Terceiro é um jogo educativo. Os valores de golpe e de contas são valores de jogo. O cálculo do
            13º segue a Lei 4.090/1962, com a tabela do IRRF simplificada — a tabela vigente está no site da Receita
            Federal. O jogo é 100% local: nada sai do seu aparelho, não há conta nem rastreamento.
          </p>
          <p className="mt-2">
            Se você recebeu uma mensagem suspeita de verdade: não clique, não responda, e confira no canal oficial —
            digitado por você. Em caso de prejuízo, registre um boletim de ocorrência e avise o banco.
          </p>
        </div>
      </footer>
    </div>
  );
}

function Setup(props: {
  salarioReais: number;
  setSalarioReais: (v: number) => void;
  meses: number;
  setMeses: (v: number) => void;
  dependentes: number;
  setDependentes: (v: number) => void;
  previa: ReturnType<typeof calcularDecimoTerceiro> | null;
  salvoExiste: boolean;
  onComecar: () => void;
}) {
  const { salarioReais, setSalarioReais, meses, setMeses, dependentes, setDependentes, previa, salvoExiste, onComecar } = props;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-floresta-900">Monte o seu dezembro</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">
          Primeiro, o seu 13º: informe o salário e os meses trabalhados em 2026. O jogo calcula as duas parcelas
          como manda a lei — e o saldo inicial de dezembro é o salário do mês + a 1ª parcela (a 2ª cai no dia 20).
        </p>
        {salvoExiste ? (
          <p className="mt-3 rounded-lg bg-floresta-100 px-3 py-2 text-sm text-floresta-950">
            Você tem um jogo salvo neste aparelho — ele continua de onde parou. Começar um novo apaga o salvo.
          </p>
        ) : (
          <p data-estado="vazio" className="mt-3 rounded-lg border border-dashed border-floresta-900/30 bg-creme-50 px-3 py-2 text-sm text-stone-700">
            Nenhum jogo salvo neste aparelho ainda. Monte o seu dezembro abaixo e toque em “Começar dezembro” — o progresso fica guardado só aqui.
          </p>
        )}
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm font-bold text-stone-800">Salário mensal bruto: {formatarBRL(reaisParaCentavos(salarioReais))}</span>
            <input
              type="range"
              min={1518}
              max={12000}
              step={10}
              value={salarioReais}
              onChange={(e) => setSalarioReais(Number(e.target.value))}
              className="mt-1 w-full accent-floresta-700"
              aria-label="Salário mensal bruto"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-stone-800">Meses trabalhados em 2026: {meses}</span>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={meses}
              onChange={(e) => setMeses(Number(e.target.value))}
              className="mt-1 w-full accent-floresta-700"
              aria-label="Meses trabalhados em 2026"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-stone-800">Dependentes (para o IRRF): {dependentes}</span>
            <input
              type="range"
              min={0}
              max={5}
              step={1}
              value={dependentes}
              onChange={(e) => setDependentes(Number(e.target.value))}
              className="mt-1 w-full accent-floresta-700"
              aria-label="Dependentes para o IRRF"
            />
          </label>
        </div>
        {previa && (
          <dl className="mt-4 grid gap-2 rounded-xl bg-creme-50 p-4 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-2"><dt className="text-stone-600">Salário de dezembro</dt><dd className="font-bold">{formatarBRL(reaisParaCentavos(salarioReais))}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">13º bruto</dt><dd className="font-bold">{formatarBRL(previa.brutoCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">1ª parcela (na conta)</dt><dd className="font-bold text-floresta-800">{formatarBRL(previa.primeiraParcelaCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">INSS sobre o 13º</dt><dd className="font-bold">− {formatarBRL(previa.inssCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">IRRF sobre o 13º</dt><dd className="font-bold">− {formatarBRL(previa.irrfCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">2ª parcela (dia 20/dez)</dt><dd className="font-bold text-floresta-800">{formatarBRL(previa.segundaParcelaCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">13º líquido total</dt><dd className="font-bold">{formatarBRL(previa.liquidoCentavos)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-stone-600">Saldo inicial em dezembro</dt><dd className="font-bold">{formatarBRL(reaisParaCentavos(salarioReais) + previa.primeiraParcelaCentavos)}</dd></div>
          </dl>
        )}
        <button
          type="button"
          onClick={onComecar}
          className="mt-4 w-full rounded-xl bg-floresta-900 px-4 py-3 text-base font-bold text-creme-50 hover:bg-floresta-800"
        >
          Começar dezembro
        </button>
      </div>
      <div className="rounded-2xl border border-dourado-600/40 bg-dourado-100 p-5">
        <h2 className="font-display text-xl font-bold text-stone-900">O cenário</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-800">
          Você começa dezembro com o salário do mês + a 1ª parcela na conta, uma dívida de {formatarBRL(90000)} no cartão (com juros de
          5% por turno) e janeiro batendo na porta: IPVA, IPTU e material escolar somam {formatarBRL(JANEIRO_TOTAL_CENTAVOS)}.
          Em 10 dias, 8 golpes vão tentar levar o seu dinheiro — e cada um deles traz os sinais explicados em linguagem
          simples. No fim, o seu janeiro depende das escolhas de dezembro.
        </p>
      </div>
    </div>
  );
}

function Resultado(props: {
  final: NonNullable<GameState['final']>;
  jogo: GameState;
  onRecomecar: () => void;
  onVerGolpes: () => void;
}) {
  const { final, jogo, onRecomecar, onVerGolpes } = props;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-dourado-600 bg-white p-6 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-dourado-600">Fim de dezembro</p>
        <h2 className="mt-2 font-display text-3xl font-bold text-floresta-900">{final.titulo}</h2>
        <p className="mx-auto mt-2 max-w-xl text-base leading-relaxed text-stone-700">{final.descricao}</p>
        <p className="mt-4 text-4xl font-bold text-dourado-600">{final.pontos} <span className="text-lg text-stone-500">/ {final.pontosMaximo} pontos</span></p>
      </div>
      <div className="grid gap-3 rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm sm:grid-cols-2">
        <p className="text-sm"><span className="font-bold">Contas de janeiro cobertas:</span> {Math.round(final.janeiroCobertura * 100)}% ({formatarBRL(jogo.buckets.janeiro)} de {formatarBRL(JANEIRO_TOTAL_CENTAVOS)})</p>
        <p className="text-sm"><span className="font-bold">Dívida no cartão:</span> {final.dividasQuitadas ? 'quitada' : `${formatarBRL(jogo.dividasCentavos)} restantes`}</p>
        <p className="text-sm"><span className="font-bold">Reserva:</span> {formatarBRL(jogo.buckets.reserva)} {final.reservaOk ? '(meta atingida)' : `(meta: ${formatarBRL(META_RESERVA_CENTAVOS)})`}</p>
        <p className="text-sm"><span className="font-bold">Presentes:</span> {formatarBRL(jogo.buckets.presentes)} {final.presentesDentroDoTeto ? '(dentro do teto)' : '(acima do teto sugerido)'}</p>
        <p className="text-sm"><span className="font-bold">Golpes evitados:</span> {final.golpesEvitados} · <span className="font-bold">caídos:</span> {final.golpesCaidos}</p>
        <p className="text-sm"><span className="font-bold">Saldo final na conta:</span> {formatarBRL(final.saldoFinalCentavos)}</p>
      </div>
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h3 className="font-display text-xl font-bold text-floresta-900">O seu dezembro, dia a dia</h3>
        <ol className="mt-3 space-y-2 text-sm">
          {jogo.historico.map((t) => {
            const evento = EVENTOS.find((e) => e.id === t.eventoId);
            return (
              <li key={t.turno} className="flex flex-wrap items-baseline gap-x-2 border-b border-stone-100 pb-2">
                <span className="font-bold text-floresta-900">Dia {t.turno}</span>
                <span>{evento?.titulo ?? t.eventoId}</span>
                <span className={t.correta ? 'font-semibold text-floresta-700' : 'font-semibold text-red-800'}>
                  {t.correta ? '· golpe evitado' : '· caiu'} ({t.pontosEvento > 0 ? `+${t.pontosEvento}` : t.pontosEvento} pts)
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRecomecar} className="rounded-xl bg-floresta-900 px-5 py-3 text-base font-bold text-creme-50 hover:bg-floresta-800">Jogar de novo</button>
        <button type="button" onClick={onVerGolpes} className="rounded-xl border-2 border-floresta-900 px-5 py-3 text-base font-bold text-floresta-900 hover:bg-floresta-50">Rever os sinais dos golpes</button>
      </div>
    </div>
  );
}

function ComoJogar() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-floresta-900">Como jogar</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed text-stone-800">
          <li><strong>Monte o seu dezembro:</strong> informe o salário e os meses trabalhados. O jogo calcula o seu 13º de verdade — 1ª parcela na conta, 2ª no dia 20.</li>
          <li><strong>Resolva o evento do dia:</strong> em cada um dos 10 dias chega uma mensagem, uma ligação ou um anúncio. Leia com calma: 8 deles são golpes. A escolha certa evita a perda e vale pontos.</li>
          <li><strong>Distribua o dinheiro:</strong> depois do evento, divida o saldo entre dívidas, contas de janeiro, presentes (com teto) e reserva. O que sobrar fica na conta — e paga as contas do mês ao fechar o dia.</li>
          <li><strong>Feche o dia:</strong> as contas do mês são descontadas e a dívida que restou cresce 5%. Se o saldo não cobrir o mês, o jogo tira dos seus baldes — e avisa.</li>
          <li><strong>Chegue a janeiro:</strong> no fim, o resultado depende de quanto de janeiro está coberto, das dívidas, da reserva e de quantos golpes você evitou. São 5 finais diferentes.</li>
        </ol>
      </div>
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-floresta-900">As contas de janeiro</h2>
        <ul className="mt-3 space-y-1 text-base text-stone-800">
          {JANEIRO_ITENS.map((item) => (
            <li key={item.nome} className="flex justify-between gap-2"><span>{item.nome}</span><span className="font-bold">{formatarBRL(item.valorCentavos)}</span></li>
          ))}
          <li className="flex justify-between gap-2 border-t border-stone-200 pt-1"><span className="font-bold">Total</span><span className="font-bold">{formatarBRL(JANEIRO_TOTAL_CENTAVOS)}</span></li>
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          Os valores são do cenário do jogo. Na vida real, o IPVA e o IPTU variam por estado, cidade e veículo — e o
          material escolar, por escola. A lição é a mesma: janeiro tem conta marcada, e dezembro é quando se guarda
          o dinheiro dela.
        </p>
      </div>
      <div className="rounded-2xl border border-dourado-600/40 bg-dourado-100 p-5">
        <h2 className="font-display text-xl font-bold text-stone-900">A regra de ouro contra golpe</h2>
        <p className="mt-1 text-base leading-relaxed text-stone-800">
          Ninguém que precisa do seu dinheiro te manda link, te liga pedindo senha ou te cobra taxa para entregar
          prêmio. Quando a mensagem pede pressa, dado ou pagamento, pare: confira no canal oficial — digitado por
          você, nunca pelo link da mensagem.
        </p>
      </div>
    </div>
  );
}

function Golpes() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-floresta-900">Os 8 golpes do jogo — e os sinais de cada um</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">
          Estude antes de jogar — ou depois, para fixar. Cada golpe mostra a mensagem como ela chega e os sinais
          explicados em linguagem simples.
        </p>
      </div>
      {GOLPES.map((golpe) => {
        const certa = golpe.opcoes.find((o) => o.correta);
        return (
          <article key={golpe.id} className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-dourado-600">{golpe.canal}</p>
            <h3 className="mt-1 font-display text-xl font-bold text-floresta-900">{golpe.titulo}</h3>
            <blockquote className="mt-2 rounded-xl bg-creme-50 p-4 text-sm leading-relaxed text-stone-800">{golpe.mensagem}</blockquote>
            <p className="mt-3 text-sm"><span className="font-bold">O certo a fazer:</span> {certa?.texto}</p>
            {certa?.sinais && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-800">
                {certa.sinais.map((sinal) => (
                  <li key={sinal}>{sinal}</li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

function Finais() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-floresta-900">Os 5 finais</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-600">
          O final depende de três coisas: quantos golpes você evitou, quanto de janeiro está coberto e se as dívidas
          foram quitadas. O placar máximo é 1000 pontos.
        </p>
      </div>
      {FINAIS.map((final) => (
        <article key={final.id} className="rounded-2xl border border-floresta-900/20 bg-white p-5 shadow-sm">
          <h3 className="font-display text-xl font-bold text-floresta-900">{final.titulo}</h3>
          <p className="mt-1 text-base leading-relaxed text-stone-800">{final.descricao}</p>
          <p className="mt-2 text-sm text-stone-600"><span className="font-bold">Como chegar:</span> {final.comoChegar}</p>
        </article>
      ))}
      <p className="text-sm text-stone-500">
        Pontos: +100 por golpe evitado, −100 por golpe sofrido, +50 por escolha acertada nos eventos legítimos,
        +100 por janeiro 100% coberto, +50 por dívidas quitadas, +50 pela reserva na meta.
      </p>
    </div>
  );
}
