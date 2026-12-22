# SplitMate Frontend — Arquitetura

## Visão Geral

PWA Angular para dividir contas de restaurante em tempo real. Comunica com o backend via HTTP + Socket.IO.

## Stack

- **Framework**: Angular 19 (standalone components, signals)
- **Deploy**: Vercel
- **Realtime**: Socket.IO Client

## Estrutura de Pastas

```
src/app/
├── pages/           # Componentes de página (standalone)
│   ├── home/
│   ├── create-table/
│   ├── table-details/
│   ├── add-item/
│   ├── saved-items/
│   ├── my-receipt/
│   └── summary/
├── services/
│   ├── table.service.ts      # Estado central + HTTP + Socket.IO
│   ├── loading.service.ts
│   ├── notification.service.ts
│   ├── haptic.service.ts
│   ├── currency.service.ts
│   └── storage.service.ts
├── models/
│   └── table.models.ts       # Interfaces TypeScript
├── interceptors/
│   └── loading.interceptor.ts
└── core/i18n/
    ├── pt-BR.json
    └── strings.service.ts
```

## Rotas

| Path | Componente | Descrição |
|------|------------|-----------|
| `/` | Home | Criar ou entrar em mesa |
| `/new-table` | CreateTable | Formulário de criação |
| `/table/:code` | TableDetails | Tela principal da mesa |
| `/table/:code/add-item` | AddItem | Adicionar item |
| `/table/:code/saved-items` | SavedItems | Itens salvos |
| `/table/:code/my-receipt` | MyReceipt | Comanda individual |
| `/table/:code/summary` | Summary | Resumo final da mesa |

## Modelos de Dados

Valores monetários são **inteiros em centavos** (ex: 1990 = R$ 19,90).

```typescript
interface Table {
  id: string;
  code: string;              // Código de 4 caracteres (ex: "A1B2")
  venueName: string;
  serviceFeeEnabled: boolean;
  isClosed: boolean;
  isSessionEnded: boolean;
  participants: Participant[];
  items: Item[];
}

interface Participant {
  id: string;
  name: string;
  claimed: boolean;   // Se alguém "sentou" nesse lugar
  isHost: boolean;    // Criador da mesa
  hasPaid: boolean;
  color: string;      // Hex para avatar (ex: "#817CF7")
}

interface Item {
  id: string;
  name: string;
  priceCents: number;
  quantity: number;
  consumedByIds: string[];  // IDs dos participantes que dividiram
}

interface TableSummary {
  code: string;
  venueName: string;
  serviceFeeEnabled: boolean;
  subtotalCents: number;
  serviceFeeCents: number;
  grandTotalCents: number;
  participants: ParticipantSummary[];
}

interface ParticipantSummary {
  participantId: string;
  name: string;
  subtotalCents: number;
  serviceFeeCents: number;    // 10% proporcional ao subtotal
  totalCents: number;
  consumedItems: ConsumedItemDetail[];
  hasPaid: boolean;
}
```

## TableService — Estado Central

Signals principais:
- `currentTable`: Mesa atual
- `tableSummary`: Resumo calculado pelo backend
- `currentParticipantId`: ID do usuário logado
- `currentParticipant`: Computed do participante atual
- `isConnected`: Status do Socket.IO

Persistência via `localStorage`:
- `splitmate_active_table_code`: Código da mesa ativa
- `splitmate_participant_id`: ID do participante logado
- `splitmate_frequent_friends`: Nomes frequentes para autocomplete

## Eventos Socket.IO (recebidos)

| Evento | Descrição |
|--------|-----------|
| `tableUpdated` | Dados atualizados (table + summary) |
| `tableClosed` | Conta fechada |
| `tableReopened` | Conta reaberta |
| `participantRemoved` | Participante removido |
| `participantUnclaimed` | Lugar liberado |
| `tableDeleted` | Mesa deletada |

## API do Backend

Base: `{environment.apiUrl}/api/v1`

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/tables` | Criar mesa |
| GET | `/tables/:code` | Buscar mesa |
| DELETE | `/tables/:code` | Deletar mesa |
| POST | `/tables/:code/participants` | Adicionar participante |
| POST | `/tables/:code/participants/:id/claim` | Ocupar lugar |
| POST | `/tables/:code/participants/:id/unclaim` | Liberar lugar |
| DELETE | `/tables/:code/participants/:id` | Remover participante |
| POST | `/tables/:code/participants/:id/pay` | Marcar como pago |
| DELETE | `/tables/:code/participants/:id/pay` | Desmarcar pagamento |
| POST | `/tables/:code/items` | Adicionar item |
| PATCH | `/tables/:code/items/:id` | Editar item |
| DELETE | `/tables/:code/items/:id` | Remover item |
| PATCH | `/tables/:code/service-fee` | Toggle taxa de serviço |
| POST | `/tables/:code/close` | Fechar conta |
| POST | `/tables/:code/reopen` | Reabrir conta |
| PATCH | `/tables/:code/host` | Transferir host |

## Verificação

Antes de apresentar mudanças, rodar:
```bash
ng build
```

## Branches

- `develop`: Branch de trabalho diário. Todas as mudanças vão aqui primeiro.
- `main`: Produção. Só recebe merge de develop quando pronto para deploy.

**Fluxo:**
1. Trabalhar sempre na `develop`
2. Commitar e fazer push para `develop`
3. Quando finalizar uma feature ou conjunto de fixes, fazer merge para `main`
4. Push na `main` dispara deploy automático (Vercel)
