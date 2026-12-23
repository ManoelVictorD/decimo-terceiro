# Produto: Décimo-Terceiro

Decimo-Terceiro: jogo/simulador em pt-BR: o 13º cai na conta e os golpes chegam junto. Decida para onde vai cada real em dezembro (dívidas, contas de janeiro, presentes com teto, reserva) enquanto eventos de golpe surgem: falso 13º, falsa central do banco, loja falsa, boleto falso de IPVA: e aprenda o sinal de cada golpe em linguagem simples. 100% local, offline, sem conta.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Árvore de oportunidade e solução (OST, A131)

North Star registrada nesta seção: partidas concluídas em que o jogador chega a janeiro com contas cobertas e reconhece os golpes de dezembro pelos sinais. É definição registrada a partir da dor e das funcionalidades reais deste repositório, sem telemetria afirmada e sem número de uso inventado.

Resultado buscado, ligado à North Star: Dezembro vira treino antes da perda real: o 13º é distribuído com janeiro em vista e cada golpe é reconhecido pelo sinal, não pelo prejuízo.

Oportunidades, a partir da dor real:

1. O 13º chega junto com dívidas, presentes e festas, e janeiro traz IPVA, IPTU e material escolar sem reserva.
2. Golpes de fim de ano usam o dinheiro novo como isca: falso 13º por link, falsa central, loja falsa e boleto falso de IPVA.
3. Conselho genérico de economizar não treina a decisão sob pressão de mensagem e ligação.

Soluções comparadas:

| Solução | Veredito | Motivo |
|---|---|---|
| Jogo de 10 dias com cálculo legal do 13º, distribuição entre dívidas, janeiro, presentes e reserva, e 8 golpes com sinal explicado (adotada) | Adotada | Treina alocação e defesa no mesmo fluxo, com consequência imediata e linguagem simples. |
| Artigo com dicas de como usar o 13º | Descartada | Leitura passiva não cria memória de decisão nem mostra o custo do erro. |
| Calculadora isolada do 13º líquido | Adiada como produto separado | O cálculo já entra no jogo; sozinho, não treina golpe nem reserva de janeiro. |
| Simulador de investimento do 13º com rentabilidade prometida | Descartada | Desvia da dor de dezembro e criaria promessa financeira indevida. |

Teste de suposição: Suposição: explicar o sinal logo após cada golpe melhora o reconhecimento no golpe seguinte. Teste: comparar acerto nos primeiros e nos últimos eventos em partidas completas de jogadores novos. Limiar declarado como hipótese: acerto médio dos três últimos eventos pelo menos 20 pontos percentuais acima dos três primeiros. Abaixo disso, as explicações são reescritas e os sinais ganham destaque antes da escolha.

## Classificação de Kano (A158)

Origem declarada: hipótese registrada a partir do README e das funcionalidades reais do repositório, sem amostra de clientes e sem coeficiente de satisfação ou de insatisfação inventado. Coeficiente só entra quando houver o par de perguntas funcional e disfuncional aplicado a amostra real. Regra: funcionalidade Obrigatória incompleta reprova o lançamento; Indiferente ou Reversa não entram sem justificativa registrada.

| Funcionalidade | Classe de Kano | Justificativa |
|---|---|---|
| Cálculo do 13º com parcelas, INSS e IRRF conforme a regra do jogo | Obrigatória | Saldo inicial errado ensina distribuição sobre dinheiro que não existe. |
| Explicação do sinal de cada golpe após a decisão | Obrigatória | Sem o sinal nomeado, o jogo pune sem ensinar. |
| Funcionamento local, offline e sem conta | Obrigatória | Treino financeiro não pode exigir cadastro nem enviar dado. |
| Distribuição entre dívidas, contas de janeiro, presentes com teto e reserva | Unidimensional | Quanto mais visível o custo de cada balde, melhor a alocação aprendida. |
| Cinco finais conforme golpes sofridos e cobertura de janeiro | Unidimensional | Desfecho proporcional às escolhas reforça causa e efeito. |
| Eventos legítimos misturados aos golpes | Atrativa | Ensina a não desconfiar de tudo e surpreende quem espera só golpe. |
| Placar máximo de 1000 pontos com custo real do erro no saldo | Atrativa | Erro que dói no saldo do jogo fixa o sinal melhor que sermão. |
| Trilha sonora natalina opcional | Indiferente | Clima não altera reconhecimento de golpe nem reserva. |
| Link para empréstimo quando o saldo fica negativo | Reversa | Ensinaria a cobrir dezembro com dívida, o oposto da lição. |
