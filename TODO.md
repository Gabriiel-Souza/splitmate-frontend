# SplitMate — Roadmap de Desenvolvimento

## Visão Geral do Fluxo

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              INÍCIO                                      │
│                         (Home Dashboard)                                 │
└─────────────────────────────────────────────────────────────────────────┘
                    │                           │
                    ▼                           ▼
        ┌───────────────────┐       ┌───────────────────┐
        │    Nova Mesa      │       │  Entrar c/ Código │
        │  (Create Table)   │       │   (Join Table)    │
        └───────────────────┘       └───────────────────┘
                    │                           │
                    └───────────┬───────────────┘
                                ▼
                ┌───────────────────────────────┐
                │      Detalhes da Mesa         │
                │  (Table Details - Todos)      │
                │  (Table Details - Individual) │
                └───────────────────────────────┘
                        │               │
                        ▼               │
            ┌───────────────────┐       │
            │  Adicionar Item   │       │
            │   (Add Item)      │───────┘
            └───────────────────┘
                                │
                                ▼
                ┌───────────────────────────────┐
                │      Fechar Conta (Modal)     │
                └───────────────────────────────┘
                                │
                                ▼
                ┌───────────────────────────────┐
                │     Resumo de Liquidação      │
                │        (Summary)              │
                └───────────────────────────────┘
```

---

## ✅ Fase 0: Fundação (Concluída)

### 0.1 Setup do Projeto
- [x] Estruturar pastas do Angular (`core/`, `services/`, `pages/`)
- [x] Configurar `styles.css` com tokens do design system
- [x] Steerings de design system, componentes e convenções

### 0.2 Componentes Shared
> Optamos por estilos inline por página em vez de componentes Angular separados — mais rápido para o MVP e alinhado com o output do Stitch.
- [x] Estilos base de botões pill, inputs, modais, avatares, badges, receipt items

### 0.3 Services (Core)
- [x] `TableService` — API + Socket.IO + estado da mesa
- [x] `StorageService` — sessionStorage/localStorage com signals
- [x] `CurrencyService` — Conversão centavos ↔ BRL
- [x] `StringsService` — i18n com pt-BR.json
- [x] `NotificationService` — toasts globais entre navegações
- [x] `LoadingService` — overlay de loading global

### 0.4 Backend Base
- [x] Modelos TypeScript (`Table`, `Participant`, `Item`, `TableSummary`)
- [x] Todos os endpoints REST (`/api/v1/`)
- [x] Socket.IO com rooms, `joinTable`, `leaveTable`, `tableUpdated`
- [x] Swagger UI em `/api/docs`
- [x] Versionamento `/api/v1/`
- [x] Endpoint `unclaim` para trocar de perfil

### 0.5 UX Base (feito junto)
- [x] Fluxo de entrar com código (2 etapas: busca + seleção)
- [x] Confirmação antes de reivindicar assento
- [x] Trocar de perfil (unclaim + reabre seletor)
- [x] Proteção contra conflito de sala ativa
- [x] Status "Na lista" e "Não adicionado"

---

## ✅ Fase 2: Home Dashboard (Concluída)

### 2.1 Tela: Início (`/`)
- [x] Header com avatar do usuário e saudação
- [x] Banner de mesa ativa com "Trocar de perfil"
- [x] Card Hero verde com total mensal
- [x] Grid de ações: "Nova mesa" / "Entrar c/ código"
- [x] Seção "Últimas comandas" com card de mesa ativa
- [x] Card de resumo: total geral, avatares, sua parte
- [x] Seção "Seus Gastos" com histórico
- [x] Bottom navigation (visual)
- [x] Lógica de conflito de sala ativa

### 2.2 Modal: Entrar com Código
- [x] Input de 4 caracteres
- [x] Preview da mesa encontrada
- [x] Lista de participantes com estados (Na lista / Já está na sala)
- [x] Confirmação antes de reivindicar ("Você é [Nome]?")
- [x] Entrada como novo participante
- [x] Integração com backend completa

---

## ✅ Fase 1: Nova Mesa (Concluída)

### 1.1 Tela: Nova Mesa (`/new-table`)
- [x] Header com back button e título
- [x] Upload de foto do estabelecimento
- [x] Segmented control: "Todos" / "Adicionados"
- [x] Campo de busca de amigos
- [x] Lista de participantes com 3 estados (confirmado, pendente, não adicionado)
- [x] Botão "Continuar →"
- [x] Integração completa com backend

---

## ✅ Fase 3: Detalhes da Mesa (Concluída)

### 3.1 Tela: Detalhes da Mesa — Todos (`/table/:code`)
- [x] Banner com foto, nome, data e código copiável
- [x] Dropdown filtro "Todos ▾" com avatares sobrepostos
- [x] Botão "+ Item"
- [x] Lista de itens agrupados (case-insensitive) estilo cupom fiscal
- [x] Badges de quem dividiu cada item
- [x] Toggle "Taxa de Serviço (10%)" interativo
- [x] Footer com média por pessoa
- [x] Botão "Fechar a Conta" com modal de confirmação + aviso
- [x] Real-time via Socket.IO

### 3.2 Tela: Detalhes da Mesa — Individual
- [x] Filtro por participante ativo (roxo com inicial)
- [x] "Total da Minha Parte" / "Total de [Nome]" contextual
- [x] Lista filtrada com proporções (1/3x, 1/2x) e "sua cota"
- [x] Taxa de serviço proporcional
- [x] Botão contextual (Fechar Minha Parte / Ver parte de / Fechar a Conta)
- [x] Confirmação de remoção de item (ação destrutiva)

---

## ✅ Fase 4: Adicionar Item (Concluída)

### 4.1 Tela: Adicionar Item (`/table/:code/add-item`)
- [x] Header com back button e título
- [x] Itens Salvos com estado vazio ilustrado
- [x] Toggle row "Salvar nos Itens Salvos" (switch)
- [x] Formulário: nome, valor (centavos), stepper de quantidade
- [x] Checklist de consumidores com "(eu)"
- [x] Preview de divisão em tempo real
- [x] Botão "Adicionar Item"
- [x] Loading global + toast pós-navegação
- [x] Integração com backend

### 4.2 Tela: Ver Todos os Itens Salvos (`/table/:code/saved-items`)
> Revisar layout com Stitch depois da implementação inicial
- [x] Header com back button
- [x] Lista de itens salvos do localStorage
- [x] Remover item com confirmação (ação destrutiva)
- [x] Editar nome e preço via modal
- [x] "+ Adicionar" → volta ao formulário com campos pré-preenchidos
- [x] Estado vazio com ícone ilustrado

---

## ✅ Fase 5: Fechar Conta (Concluída)

### 5.1 Modal: Fechar Conta
- [x] Overlay com blur sobre a tela de detalhes
- [x] Gradiente roxo no topo com "SEU TOTAL" e valor
- [x] Total da mesa com linha pontilhada
- [x] Aviso para fechar conta geral vs. minha parte
- [x] Botões "✕ Não" e "✓ Sim"

### 5.2 Tela: Resumo de Liquidação (`/table/:code/summary`)
- [x] Fundo com gradiente roxo
- [x] Recibo branco com badge "Comanda Fechada"
- [x] Foto do estabelecimento
- [x] Lista de participantes com valor individual e status Pago/Pendente
- [x] Subtotal, taxa de serviço, divisão auditada
- [x] Total da comanda em verde
- [x] Borda serrilhada decorativa
- [x] Compartilhar com mensagem detalhada (valor por pessoa)
- [x] Salvar no Histórico (placeholder)

---

## Fase 6: Polish & Extras

### 6.1 UX Improvements
- [x] Loading overlay global com logo do app
- [x] Toast de sucesso pós-navegação
- [x] Animações de transição entre telas (View Transitions API)
- [x] Ações destrutivas com confirmação obrigatória (steering)
- [ ] Skeletons de carregamento
- [x] Vibração haptic em ações importantes (mobile)

### 6.2 Persistência Local
- [x] Mesa ativa no sessionStorage
- [x] Recuperar sessão ao recarregar (F5)
- [x] Histórico de amigos frequentes no localStorage
- [x] Itens favoritos no localStorage
- [x] Reconexão automática do Socket.IO
- [x] Histórico de mesas finalizadas na Home

### 6.3 Funcionalidades Adicionais
- [x] Área de perfil para troca de nome e cor do avatar
- [x] Ao inserir código da sala, caso o usuário já tenha nome e não esteja na lista, entrar com o nome do perfil (auto-join)
- [ ] Área de notificações (botão escondido por enquanto)
- [ ] Itens favoritos/salvos — ícones diferenciados por categoria de item (bar, restaurante, etc.)
- [x] Editar item já adicionado na comanda
- [x] Remover participante da mesa
- [x] Compartilhar via Web Share API (iOS Safari compatível)
- [x] Participante ao sair remove seus itens órfãos da comanda
- [x] Fechar comanda para todos marca todos como pagos

---

## Progresso Geral

- [x] Setup dos repositórios e credenciais Git
- [x] Design System documentado (steerings)
- [x] Tokens CSS implementados
- [x] **Fase 0 — Fundação** ✅
- [x] **Fase 2 — Home Dashboard** ✅
- [x] **Fase 1 — Nova Mesa** ✅
- [x] **Fase 3 — Detalhes da Mesa** ✅
- [x] **Fase 4 — Adicionar Item** ✅
- [x] **Fase 5 — Fechar Conta / Resumo** ✅
- [ ] Fase 6 — Polish
- [ ] Fase 7 — Segurança

---

## Fase 7: Segurança (Pós-MVP)

### 7.1 Dados Sensíveis
- [ ] Mover URLs de backend para variáveis de ambiente (sem expor em código fonte)
- [ ] Configurar CORS restrito — aceitar apenas domínio do Vercel em produção
- [ ] Rate limiting nas rotas da API (ex: `express-rate-limit`)
- [ ] Sanitização de inputs no backend (nomes, valores)

### 7.2 Autenticação
- [ ] Definir estratégia: JWT por sessão vs. magic link vs. OAuth (Google/Apple)
- [ ] Endpoint de criação de sessão autenticada
- [ ] Middleware de autenticação nas rotas protegidas
- [ ] Persistência real de dados (banco de dados — substituir in-memory store)
- [ ] Associar histórico de comandas ao usuário autenticado

### 7.3 Círculos de Amigos
- [ ] Definir nome final do conceito (Círculos, Grupos, Galera, Roda...)
- [ ] Model `Circle` com id, nome, emoji e lista de participantes
- [ ] Endpoints CRUD: `POST /circles`, `GET /circles`, `PATCH /circles/:id`, `DELETE /circles/:id`
- [ ] Associar círculos ao usuário autenticado
- [ ] Ao abrir mesa, permitir selecionar um círculo para pré-popular participantes
- [ ] Tela de gerenciamento de círculos
