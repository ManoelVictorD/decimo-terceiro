/**
 * golpes.ts — o catálogo de eventos do jogo.
 *
 * 8 golpes reais de fim de ano + 2 eventos legítimos. Cada golpe traz a
 * mensagem como o jogador a receberia, 3 escolhas (só uma é a certa) e a
 * explicação dos sinais em linguagem simples — sem termo técnico sem
 * explicação. Os valores de perda são valores de jogo, ditos como tais.
 *
 * Fontes dos padrões: golpes de fim de ano noticiados em dez/2026
 * (falso 13º antecipado, falsa central do banco, loja falsa, boleto falso
 * de IPVA/IPTU por WhatsApp, falso Pix de reembolso, falso sorteio, falso
 * auxílio do governo, falso e-mail da Receita). Ver README § "De onde
 * vieram os golpes".
 */

export interface OpcaoEvento {
  id: string;
  texto: string;
  /** A única escolha certa do evento. */
  correta: boolean;
  /** Efeito no dinheiro (centavos, negativo = perda). Só aplicado quando escolhida. */
  dinheiroCentavos: number;
  /** Efeito no placar (pontos). */
  pontos: number;
  /** O que o jogo responde depois da escolha. */
  feedback: string;
  /** Sinais do golpe explicados em linguagem simples (só nas opções corretas de golpe). */
  sinais?: string[];
  /**
   * Quando definido, o valor gasto não some: ele é transferido para este
   * balde (ex.: comprar os presentes move o dinheiro para o balde de
   * presentes, em vez de desaparecer da economia do jogo).
   */
  paraBalde?: 'dividas' | 'janeiro' | 'presentes' | 'reserva';
}

export interface EventoJogo {
  id: string;
  tipo: 'golpe' | 'legitimo';
  titulo: string;
  canal: string;
  mensagem: string;
  opcoes: OpcaoEvento[];
}

export const PERDA_FALSO_DECIMO_CENTAVOS = 45_000;
export const PERDA_FALSA_CENTRAL_CENTAVOS = 80_000;
export const PERDA_LOJA_FALSA_CENTAVOS = 35_000;
export const PERDA_BOLETO_IPVA_CENTAVOS = 78_000;
export const PERDA_PIX_REEMBOLSO_CENTAVOS = 30_000;
export const PERDA_SORTEIO_CENTAVOS = 15_000;
export const PERDA_AUXILIO_CENTAVOS = 25_000;
export const PERDA_EMAIL_RECEITA_CENTAVOS = 50_000;

export const EVENTOS: EventoJogo[] = [
  {
    id: 'falso-decimo',
    tipo: 'golpe',
    titulo: 'Antecipe seu 13º agora',
    canal: 'WhatsApp — número desconhecido',
    mensagem:
      'Olá! Somos do setor de benefícios. Seu 13º salário já está liberado para antecipação. Clique no link e confirme seus dados para receber ainda hoje, sem taxa. Oferta válida só até meia-noite!',
    opcoes: [
      {
        id: 'ignorar',
        texto: 'Ignorar e apagar a mensagem',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! O 13º não precisa de link nenhum para cair na conta: ele vem na folha de pagamento, na data da lei. Quem pede para você "confirmar dados" por link quer roubar a sua conta.',
        sinais: [
          'O 13º cai direto na sua conta, pela empresa — ninguém precisa te mandar link para liberar.',
          'Pressa ("só até meia-noite") é o truque clássico: é para você clicar sem pensar.',
          'Número desconhecido no WhatsApp se passando por "setor de benefícios" não existe.',
          'Pedir para confirmar dados por link é pedir a chave da sua conta.',
        ],
      },
      {
        id: 'clicar',
        texto: 'Clicar no link e confirmar os dados',
        correta: false,
        dinheiroCentavos: -PERDA_FALSO_DECIMO_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. O link era uma página falsa igual à do banco — e os dados que você digitou foram usados para esvaziar parte da sua conta. Perda de R$ 450,00.',
        sinais: [
          'O 13º cai direto na sua conta, pela empresa — ninguém precisa te mandar link para liberar.',
          'Pressa ("só até meia-noite") é o truque clássico: é para você clicar sem pensar.',
        ],
      },
      {
        id: 'responder',
        texto: 'Responder pedindo mais informações',
        correta: false,
        dinheiroCentavos: -PERDA_FALSO_DECIMO_CENTAVOS,
        pontos: -100,
        feedback:
          'Responder já confirma que o número é de uma pessoa real — e o golpista insiste até você clicar. Era golpe: a conversa era a isca. Perda de R$ 450,00.',
        sinais: [
          'Responder a golpe confirma que seu número existe — e a insistência vem depois.',
          'O 13º não precisa de link nem de conversa para cair na conta.',
        ],
      },
    ],
  },
  {
    id: 'falsa-central',
    tipo: 'golpe',
    titulo: 'Ligação da "central do banco"',
    canal: 'Ligação — número parecido com o do banco',
    mensagem:
      '"Aqui é da central de segurança do seu banco. Identificamos uma compra suspeita de R$ 1.899,00 no seu cartão. Para cancelar, preciso que você confirme a senha do aplicativo e o código que chegou por SMS."',
    opcoes: [
      {
        id: 'desligar',
        texto: 'Desligar e ligar você mesmo para o número oficial do banco',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Banco de verdade nunca pede senha nem código por telefone. Se houver mesmo uma compra suspeita, é você quem liga para o número oficial — nunca o contrário.',
        sinais: [
          'Banco nunca pede senha do aplicativo nem código por telefone. Nunca.',
          'O número parecer com o do banco não prova nada: dá para falsificar o número que aparece na tela.',
          'O medo ("compra suspeita") é para você obedecer sem pensar.',
          'A checagem certa é sempre você ligar para o número oficial — o do verso do cartão.',
        ],
      },
      {
        id: 'confirmar',
        texto: 'Confirmar a senha e o código para "cancelar"',
        correta: false,
        dinheiroCentavos: -PERDA_FALSA_CENTRAL_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. Com a senha e o código, o golpista entrou na sua conta e fez transferências. Perda de R$ 800,00.',
        sinais: [
          'Banco nunca pede senha do aplicativo nem código por telefone. Nunca.',
          'Quem liga pedindo dado de segurança está pedindo a chave da sua conta.',
        ],
      },
      {
        id: 'conferir-app',
        texto: 'Dizer que vai conferir no aplicativo e desligar',
        correta: false,
        dinheiroCentavos: 0,
        pontos: 25,
        feedback:
          'Você não caiu — mas quase. Conferir no aplicativo é o caminho certo, e desligar também. Só faltou ligar para o número oficial para confirmar se havia mesmo algo errado. Nenhuma perda, mas o susto ficou.',
        sinais: [
          'Banco nunca pede senha nem código por telefone.',
          'A checagem certa é ligar para o número oficial do banco, o do verso do cartão.',
        ],
      },
    ],
  },
  {
    id: 'loja-falsa',
    tipo: 'golpe',
    titulo: 'Celular pela metade do preço',
    canal: 'Anúncio em rede social — loja "Ofertas de Natal"',
    mensagem:
      'SMARTPHONE TOP DE LINHA — de R$ 3.999 por R$ 1.499, só hoje! Frete grátis para todo o Brasil. Pagamento só por Pix antecipado. Estoque limitado — corra que acaba! Centenas de avaliações 5 estrelas.',
    opcoes: [
      {
        id: 'verificar',
        texto: 'Procurar a loja fora do anúncio antes de comprar',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Você procurou a loja pelo nome e achou reclamações: gente que pagou e nunca recebeu nada. Preço bom demais, Pix antecipado e pressa são os três sinais juntos.',
        sinais: [
          'Preço muito abaixo do normal é isca: ninguém vende com prejuízo.',
          'Só aceitar Pix antecipado tira de você qualquer proteção: depois de enviado, não tem como voltar.',
          '"Só hoje" e "estoque limitado" são pressa fabricada para você não pesquisar.',
          'Avaliação dentro do anúncio não vale nada — é o golpista que escreve.',
        ],
      },
      {
        id: 'comprar',
        texto: 'Comprar agora pelo Pix antes que acabe',
        correta: false,
        dinheiroCentavos: -PERDA_LOJA_FALSA_CENTAVOS,
        pontos: -100,
        feedback:
          'Era loja falsa. O Pix foi para uma conta de laranja e o celular nunca chegou. Perda de R$ 350,00 (o valor do "celular" com o desconto falso).',
        sinais: [
          'Preço muito abaixo do normal é isca.',
          'Só Pix antecipado = sem proteção nenhuma.',
        ],
      },
      {
        id: 'cartao',
        texto: 'Comprar, mas só se aceitar cartão',
        correta: false,
        dinheiroCentavos: -PERDA_LOJA_FALSA_CENTAVOS,
        pontos: -100,
        feedback:
          'A loja "aceitou" o cartão — mas o link de pagamento era falso e clonou o seu cartão. Loja falsa não fica verdadeira porque aceita cartão. Perda de R$ 350,00.',
        sinais: [
          'Cartão não protege contra loja que não existe: o problema é o vendedor, não o jeito de pagar.',
          'Preço muito abaixo do normal continua sendo isca.',
        ],
      },
    ],
  },
  {
    id: 'boleto-ipva',
    tipo: 'golpe',
    titulo: 'Boleto do IPVA chegou no WhatsApp',
    canal: 'WhatsApp — "Detran"',
    mensagem:
      'Seu IPVA 2027 já está disponível. Evite multa e juros: pague agora com 10% de desconto pelo boleto em anexo ou pelo QR Code Pix. O prazo vence hoje. Detran — Departamento de Trânsito.',
    opcoes: [
      {
        id: 'canal-oficial',
        texto: 'Ignorar e emitir o boleto só no site/app oficial do Detran',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Boleto de imposto nunca chega por WhatsApp. O certo é você entrar no site ou no aplicativo oficial do Detran e gerar o boleto lá — e conferir se o beneficiário é o órgão, não uma pessoa.',
        sinais: [
          'Detran não manda boleto por WhatsApp, SMS ou e-mail.',
          'Desconto e "prazo vence hoje" são pressa para você pagar sem conferir.',
          'No boleto falso, o dinheiro vai para uma pessoa — no verdadeiro, vai para o órgão.',
          'A regra de ouro: o boleto você gera, ninguém te entrega pronto.',
        ],
      },
      {
        id: 'pagar',
        texto: 'Pagar o boleto para aproveitar o desconto',
        correta: false,
        dinheiroCentavos: -PERDA_BOLETO_IPVA_CENTAVOS,
        pontos: -100,
        feedback:
          'Era boleto falso. O dinheiro foi para a conta do golpista — e o IPVA de verdade continua em aberto, com multa e juros. Perda de R$ 780,00.',
        sinais: [
          'Detran não manda boleto por WhatsApp.',
          'No boleto falso, o beneficiário é uma pessoa, não o órgão.',
        ],
      },
      {
        id: 'conferir-beneficiario',
        texto: 'Conferir o beneficiário no boleto antes de pagar',
        correta: false,
        dinheiroCentavos: 0,
        pontos: 25,
        feedback:
          'Você conferiu e viu que o beneficiário era uma pessoa física — e não pagou. Foi por pouco: o certo é nem abrir boleto que chega por WhatsApp, e gerar o seu no canal oficial. Nenhuma perda.',
        sinais: [
          'Conferir o beneficiário ajuda — mas o certo é gerar o boleto no canal oficial.',
          'Detran não manda boleto por WhatsApp.',
        ],
      },
    ],
  },
  {
    id: 'pix-reembolso',
    tipo: 'golpe',
    titulo: 'Reembolso de R$ 297,40 liberado',
    canal: 'SMS — remetente "BANCO"',
    mensagem:
      'BANCO: identificamos uma cobrança indevida de R$ 297,40 na sua conta. Seu reembolso já está liberado. Acesse o link para confirmar a chave Pix e receber em até 10 minutos.',
    opcoes: [
      {
        id: 'apagar',
        texto: 'Apagar o SMS e conferir o extrato no aplicativo do banco',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Reembolso de verdade aparece no extrato do aplicativo — e nunca precisa de link. Você conferiu: não havia cobrança nenhuma. O SMS era isca.',
        sinais: [
          'Banco não avisa reembolso por SMS com link.',
          'O remetente parecer "BANCO" não prova nada: o nome do remetente pode ser falsificado.',
          'Valor exato com centavos ("R$ 297,40") é detalhe de mentira bem feita — parece real de propósito.',
          'A checagem é sempre no aplicativo oficial, digitado por você.',
        ],
      },
      {
        id: 'clicar-link',
        texto: 'Clicar no link e confirmar a chave Pix',
        correta: false,
        dinheiroCentavos: -PERDA_PIX_REEMBOLSO_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. O link pedia a senha do aplicativo "para confirmar" — e a confirmação era uma transferência para o golpista. Perda de R$ 300,00.',
        sinais: [
          'Banco não avisa reembolso por SMS com link.',
          'Nenhum reembolso pede senha para acontecer.',
        ],
      },
      {
        id: 'ligar-numero-sms',
        texto: 'Ligar para o número que mandou o SMS',
        correta: false,
        dinheiroCentavos: -PERDA_PIX_REEMBOLSO_CENTAVOS,
        pontos: -100,
        feedback:
          'O número era do golpista — ele confirmou o "reembolso" e te guiou até digitar a senha no aplicativo falso. Era golpe. Perda de R$ 300,00.',
        sinais: [
          'Ligar para o número que te mandou o golpe é pedir confirmação ao próprio golpista.',
          'O número certo é o oficial — o do verso do cartão ou do site do banco.',
        ],
      },
    ],
  },
  {
    id: 'falso-sorteio',
    tipo: 'golpe',
    titulo: 'Você ganhou um sorteio de Natal!',
    canal: 'Instagram — perfil com o nome de uma marca famosa',
    mensagem:
      'PARABÉNS! Você foi sorteado no Sorteio de Natal e ganhou um vale-compras de R$ 1.000,00. Para resgatar, pague só a taxa de envio de R$ 49,90 pelo link e envie o comprovante no direct. Vagas limitadas!',
    opcoes: [
      {
        id: 'ignorar-sorteio',
        texto: 'Ignorar: prêmio de verdade não cobra taxa para entregar',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Prêmio que pede pagamento para ser entregue não é prêmio — é a taxa que é o golpe. E sorteio de verdade não avisa ganhador por direct de perfil que você nunca seguiu.',
        sinais: [
          'Prêmio de verdade não cobra taxa, frete ou "custo de envio" para entregar.',
          'Você não participou de sorteio nenhum — ninguém ganha um sorteio em que não se inscreveu.',
          'Perfil com nome de marca famosa e poucos seguidores é cópia: o perfil real tem selo e histórico.',
        ],
      },
      {
        id: 'pagar-taxa',
        texto: 'Pagar a taxa de R$ 49,90 para resgatar',
        correta: false,
        dinheiroCentavos: -PERDA_SORTEIO_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. Depois da "taxa" vieram mais duas taxas — e o vale-compras nunca existiu. Perda de R$ 150,00.',
        sinais: [
          'Prêmio de verdade não cobra taxa para entregar.',
          'Ninguém ganha sorteio em que não se inscreveu.',
        ],
      },
      {
        id: 'compartilhar',
        texto: 'Compartilhar com amigos para "garantir" o prêmio',
        correta: false,
        dinheiroCentavos: -PERDA_SORTEIO_CENTAVOS,
        pontos: -100,
        feedback:
          'Compartilhar espalhou o golpe para os seus amigos — e o link de "resgate" te levou a pagar a taxa. Era golpe. Perda de R$ 150,00.',
        sinais: [
          'Compartilhar antes de checar espalha o golpe.',
          'Prêmio que pede pagamento não é prêmio.',
        ],
      },
    ],
  },
  {
    id: 'falso-auxilio',
    tipo: 'golpe',
    titulo: 'Auxílio de Natal do governo liberado',
    canal: 'E-mail — "gov.br — Auxílio Natalino"',
    mensagem:
      'Prezado cidadão, o Auxílio Natalino de R$ 600,00 foi liberado para o seu CPF. Para receber, atualize seu cadastro no link abaixo e informe seus dados bancários. O prazo termina hoje. Governo Federal.',
    opcoes: [
      {
        id: 'checar-gov',
        texto: 'Ignorar o e-mail e checar só no aplicativo oficial do governo',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! Benefício do governo se consulta no aplicativo oficial ou no site gov.br digitado por você — nunca por link de e-mail. E governo não pede dado bancário por e-mail.',
        sinais: [
          'Governo não pede dado bancário por e-mail nem por link.',
          'O remetente pode dizer "gov.br" e não ser: o que vale é o endereço de verdade do remetente.',
          'Benefício novo que você nunca ouviu falar, com prazo de hoje, é isca de fim de ano.',
          'A checagem é sempre no aplicativo oficial, aberto por você.',
        ],
      },
      {
        id: 'atualizar-cadastro',
        texto: 'Clicar e atualizar o cadastro com os dados bancários',
        correta: false,
        dinheiroCentavos: -PERDA_AUXILIO_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. O site era uma cópia do gov.br e os dados bancários foram usados para esvaziar parte da conta. Perda de R$ 250,00.',
        sinais: [
          'Governo não pede dado bancário por e-mail.',
          'Site parecido com o oficial não é o oficial.',
        ],
      },
      {
        id: 'encaminhar',
        texto: 'Encaminhar para a família perguntando se é verdade',
        correta: false,
        dinheiroCentavos: 0,
        pontos: 25,
        feedback:
          'Você não clicou — mas encaminhar espalhou o golpe para a família. O certo é apagar e avisar: "é golpe, não cliquem". Nenhuma perda de dinheiro, mas o golpe andou.',
        sinais: [
          'Encaminhar golpe para "perguntar" espalha o golpe.',
          'Benefício do governo se consulta no aplicativo oficial.',
        ],
      },
    ],
  },
  {
    id: 'email-receita',
    tipo: 'golpe',
    titulo: 'Pendência na Receita Federal',
    canal: 'E-mail — "Receita Federal — Malha Fina"',
    mensagem:
      'Identificamos uma pendência no seu CPF que pode gerar multa de R$ 1.240,00. Regularize agora: baixe o documento em anexo ou clique no link para gerar a guia de pagamento com desconto. Receita Federal do Brasil.',
    opcoes: [
      {
        id: 'ignorar-receita',
        texto: 'Ignorar e consultar só no e-CAC / aplicativo oficial',
        correta: true,
        dinheiroCentavos: 0,
        pontos: 100,
        feedback:
          'Certo! A Receita não cobra pendência por e-mail com anexo nem com link de guia. Pendência de verdade aparece no e-CAC — o portal oficial, aberto por você.',
        sinais: [
          'Receita Federal não envia boleto, guia ou documento por e-mail.',
          'Anexo de e-mail de "Receita" é o jeito clássico de instalar programa malicioso.',
          'Multa com desconto e pressa é o medo trabalhando para o golpista.',
          'A checagem é no e-CAC, o portal oficial, digitado por você.',
        ],
      },
      {
        id: 'baixar-anexo',
        texto: 'Baixar o anexo para ver a pendência',
        correta: false,
        dinheiroCentavos: -PERDA_EMAIL_RECEITA_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. O anexo instalou um programa que roubou as senhas salvas no computador — e o prejuízo veio na conta. Perda de R$ 500,00.',
        sinais: [
          'Receita não envia documento por e-mail.',
          'Anexo de remetente desconhecido nunca se abre.',
        ],
      },
      {
        id: 'pagar-guia',
        texto: 'Gerar a guia pelo link para pagar com desconto',
        correta: false,
        dinheiroCentavos: -PERDA_EMAIL_RECEITA_CENTAVOS,
        pontos: -100,
        feedback:
          'Era golpe. A guia era falsa: o dinheiro foi para o golpista e a "pendência" nunca existiu. Perda de R$ 500,00.',
        sinais: [
          'Receita não envia guia de pagamento por e-mail.',
          'Desconto e pressa são os truques para você não conferir.',
        ],
      },
    ],
  },
  {
    id: 'loja-real-desconto',
    tipo: 'legitimo',
    titulo: 'Oferta na loja de sempre',
    canal: 'Aplicativo da loja onde você já comprou',
    mensagem:
      'A loja onde você compra há anos está com 20% de desconto nos presentes — e o preço final fica dentro do teto que você planejou. O pagamento é no cartão, no aplicativo oficial, com entrega rastreada. Comprar agora ou esperar?',
    opcoes: [
      {
        id: 'comprar-presentes',
        texto: 'Comprar os presentes agora, dentro do teto',
        correta: true,
        dinheiroCentavos: -12_000,
        pontos: 50,
        paraBalde: 'presentes',
        feedback:
          'Boa: loja conhecida, aplicativo oficial, preço dentro do teto e pagamento com proteção do cartão. Os presentes estão garantidos sem estourar o plano. Custo de R$ 120,00.',
      },
      {
        id: 'esperar-presentes',
        texto: 'Esperar — pode aparecer algo mais barato',
        correta: false,
        dinheiroCentavos: 0,
        pontos: 0,
        feedback:
          'Esperar também é válido — mas sem presente garantido, o risco é deixar para a última hora e pagar mais caro (ou cair numa loja falsa na pressa). Nenhum custo agora.',
      },
    ],
  },
  {
    id: 'amigo-emprestimo',
    tipo: 'legitimo',
    titulo: 'Um amigo pede R$ 200 emprestados',
    canal: 'Mensagem de um amigo de verdade',
    mensagem:
      '"Fala! Tô apertado até o dia 5, quando cai meu pagamento. Você me empresta R$ 200? Te devolvo no dia 5, prometo." É um amigo próximo, que já te emprestou antes e pagou certinho.',
    opcoes: [
      {
        id: 'emprestar',
        texto: 'Emprestar os R$ 200 e anotar a data',
        correta: true,
        dinheiroCentavos: -20_000,
        pontos: 30,
        feedback:
          'Você emprestou e anotou: R$ 200,00 para voltar no dia 5. Amigo de verdade, histórico bom, valor que não quebra o seu plano. O dinheiro volta no turno seguinte.',
      },
      {
        id: 'negar',
        texto: 'Não emprestar — o dinheiro está contado',
        correta: false,
        dinheiroCentavos: 0,
        pontos: 0,
        feedback:
          'Também é uma escolha válida: dinheiro contado não se empresta. Só não confunda amigo de verdade com golpe: aqui não havia sinal nenhum de golpe — era uma pessoa conhecida, com histórico.',
      },
    ],
  },
];

export const GOLPES: EventoJogo[] = EVENTOS.filter((e) => e.tipo === 'golpe');

export function buscarEvento(id: string): EventoJogo | undefined {
  return EVENTOS.find((e) => e.id === id);
}
