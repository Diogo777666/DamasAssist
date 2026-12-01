# Damas Assist — MVP 0.1

Assistente local para montar posições de Damas Brasileiras e receber uma sugestão legal. O projeto usa HTML, CSS e JavaScript puros; não requer login, servidor, banco de dados ou serviços externos. As posições e o jogador da vez são guardados no LocalStorage do navegador.

## Abrir no Google Chrome

1. Baixe ou extraia a pasta do projeto no computador.
2. Abra `index.html` diretamente no Google Chrome.
3. Use as ferramentas à direita para escolher uma peça e clique em uma casa escura para colocá-la. Selecione **Remover peça** para apagar uma peça.
4. Escolha o jogador da vez e clique em **Analisar jogada**. A origem e o destino sugeridos ficam destacados no tabuleiro.
5. Depois de executar a jogada no tabuleiro físico, ajuste manualmente a posição digital e analise novamente.

**Câmera:** clique em **Abrir câmera** e conceda permissão ao Chrome. Se o navegador não permitir acesso à câmera ao abrir o arquivo local, use **Escolher imagem** para carregar uma fotografia do dispositivo. A imagem serve apenas como referência: não há reconhecimento automático das peças.

**Privacidade:** a posição é salva somente no LocalStorage do navegador. Fotografias não são enviadas a nenhum serviço.

## Regras e análise

O motor é independente da interface e implementa movimentos diagonais, captura obrigatória em qualquer direção, capturas múltiplas, lei da maioria, damas de longo alcance, promoção e alternância de jogador (feita pelo usuário ao atualizar o tabuleiro). A sugestão usa Minimax com poda Alpha-Beta e profundidade limitada a quatro jogadas. O motor não faz jogadas no tabuleiro.

## Testes do motor

Com Node.js instalado, abra um terminal nesta pasta e execute:

```text
node --test tests/game-engine.test.js
```

Node.js é necessário apenas para executar os testes; o aplicativo funciona no Chrome sem ele.
