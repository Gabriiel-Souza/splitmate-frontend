# Convenções de Código — SplitMate Frontend

Regras obrigatórias para manter consistência no projeto Angular.

---

## 1. Idioma

### Código: Inglês

Todos os identificadores devem ser em **inglês**:

```typescript
// ✅ Correto
const participantId = 'abc123';
interface Table { venueName: string; }
function calculateTotal(): number { }
class TableService { }

// ❌ Errado
const idParticipante = 'abc123';
interface Mesa { nomeEstabelecimento: string; }
```

Isso inclui:
- Variáveis e constantes
- Interfaces e tipos
- Funções e métodos
- Classes CSS
- Nomes de arquivos

### Interface: Português Brasileiro (via StringsService)

Todos os textos visíveis ao usuário devem vir do `StringsService`, **nunca hardcoded**:

```typescript
// ✅ Correto — usar StringsService
strings = inject(StringsService);

// No template
{{ strings.get('home.greeting', { name: userName() }) }}
{{ strings.get('addItem.namePlaceholder') }}
{{ strings.get('errors.tableNotFound') }}

// ❌ Errado — texto hardcoded
<h1>Olá, Gabriel!</h1>
<input placeholder="Ex: Batata Frita..." />
```

### Estrutura do i18n

```
src/app/core/i18n/
├── pt-BR.json          # Strings em português
├── strings.service.ts  # Serviço de acesso
└── (futuro) en-US.json # Outros idiomas
```

### Formato das Chaves

```typescript
// Hierarquia: secao.subsecao.chave
'home.greeting'           // => "Olá, {{name}}!"
'addItem.splitPreview'    // => "Dividido por {{count}} pessoas: {{value}} / pessoa"
'errors.tableNotFound'    // => "Mesa não encontrada"
```

### Interpolação de Parâmetros

Use `{{param}}` no JSON e passe os valores no `get()`:

```json
{
  "home": {
    "greeting": "Olá, {{name}}!"
  }
}
```

```typescript
strings.get('home.greeting', { name: 'Gabriel' })
// => "Olá, Gabriel!"
```

---

## 2. Valores Monetários

### Regra Fundamental

**Todos os valores monetários são armazenados e calculados como inteiros em centavos.**

```typescript
// ✅ Correto
interface Item {
  priceCents: number;  // 1990 = R$ 19,90
}

// ❌ Errado — NUNCA usar float para dinheiro
interface Item {
  price: number;  // 19.90
}
```

### Nomenclatura

Sempre usar o sufixo `Cents`:
- `priceCents`
- `totalCents`
- `grandTotalCents`
- `serviceFeeCents`
- `couvertCents`

### Formatação (apenas na exibição)

```typescript
// No serviço ou pipe
formatCentsToBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

// No template
{{ item.priceCents | brl }}  // => "R$ 19,90"
```

---

## 3. Estrutura de Arquivos

```
src/app/
├── core/                    # Singleton: services, guards, interceptors
│   ├── services/
│   │   ├── table.service.ts
│   │   ├── storage.service.ts
│   │   └── currency.service.ts
│   └── models/
│       └── table.models.ts
├── shared/                  # Componentes reutilizáveis
│   ├── components/
│   │   ├── button/
│   │   ├── avatar/
│   │   ├── card/
│   │   ├── input/
│   │   ├── modal/
│   │   └── ...
│   └── pipes/
│       └── currency.pipe.ts
├── features/                # Telas/módulos por funcionalidade
│   ├── home/
│   ├── create-table/
│   ├── table-details/
│   ├── add-item/
│   └── summary/
├── app.ts
├── app.routes.ts
└── app.config.ts
```

### Nomenclatura de Arquivos

| Tipo | Padrão | Exemplo |
|------|--------|---------|
| Componente | `kebab-case.component.ts` | `avatar-stack.component.ts` |
| Serviço | `kebab-case.service.ts` | `table.service.ts` |
| Model | `kebab-case.models.ts` | `table.models.ts` |
| Pipe | `kebab-case.pipe.ts` | `currency.pipe.ts` |

---

## 4. Angular Patterns

### Standalone Components (obrigatório)

```typescript
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent { }
```

### Signals (preferir sobre BehaviorSubject)

```typescript
// ✅ Preferido
table = signal<Table | null>(null);
isLoading = signal(false);
participantCount = computed(() => this.table()?.participants.length ?? 0);

// ❌ Evitar (exceto para streams complexos)
table$ = new BehaviorSubject<Table | null>(null);
```

### Control Flow Nativo (obrigatório)

```html
<!-- ✅ Correto -->
@if (isLoading()) {
  <app-loading />
} @else {
  <div class="content">...</div>
}

@for (item of items(); track item.id) {
  <app-item [item]="item" />
}

<!-- ❌ Evitar -->
<div *ngIf="isLoading">...</div>
<div *ngFor="let item of items">...</div>
```

### Injeção com `inject()`

```typescript
// ✅ Preferido
export class HomeComponent {
  private tableService = inject(TableService);
  private router = inject(Router);
}

// ❌ Evitar
export class HomeComponent {
  constructor(
    private tableService: TableService,
    private router: Router
  ) { }
}
```

### Inputs com `input()` (Signal Inputs)

```typescript
// ✅ Preferido
name = input.required<string>();
size = input<AvatarSize>('md');
disabled = input(false);

// ❌ Evitar
@Input() name!: string;
@Input() size: AvatarSize = 'md';
```

### Outputs com `output()`

```typescript
// ✅ Preferido
change = output<string>();

// ❌ Evitar
@Output() change = new EventEmitter<string>();
```

---

## 5. CSS

### Escopo

Cada componente tem seus estilos encapsulados no próprio arquivo `.css`.
Variáveis globais do design system ficam em `src/styles.css`.

### Nomenclatura de Classes

Usar convenção simples e descritiva:

```css
/* ✅ Bom */
.card { }
.card-title { }
.card-hero { }
.receipt-item { }
.receipt-item-price { }
.btn-primary { }

/* ❌ Evitar BEM completo */
.card__title--large { }
```

### Mobile-First

O layout base é para mobile. Media queries apenas se necessário:

```css
.container {
  padding: var(--spacing-4);
}

/* Apenas se necessário */
@media (min-width: 480px) {
  .container {
    padding: var(--spacing-6);
  }
}
```

---

## 6. Persistência Local

### sessionStorage (dados da sessão)

```typescript
const KEYS = {
  ACTIVE_TABLE_CODE: 'splitmate_active_table_code',
  PARTICIPANT_ID: 'splitmate_participant_id'
};
```

- Sobrevive a F5
- Limpa ao fechar aba

### localStorage (dados persistentes)

```typescript
const KEYS = {
  FREQUENT_FRIENDS: 'splitmate_frequent_friends',
  USER_NAME: 'splitmate_user_name'
};
```

- Persiste entre sessões
- Histórico de amigos para criar mesas mais rápido

### Encapsular em StorageService

```typescript
@Injectable({ providedIn: 'root' })
export class StorageService {
  getActiveTableCode(): string | null { }
  setActiveTableCode(code: string): void { }
  clearSession(): void { }
}
```

---

## 7. Git

### Commits (português)

Formato: `tipo: descrição`

| Tipo | Uso |
|------|-----|
| `feat:` | Nova funcionalidade |
| `fix:` | Correção de bug |
| `style:` | CSS, formatação |
| `refactor:` | Refatoração sem mudança de comportamento |
| `docs:` | Documentação |
| `chore:` | Manutenção |

Exemplos:
```
feat: adiciona tela de criação de mesa
fix: corrige cálculo da taxa de serviço
style: ajusta espaçamento do card hero
refactor: extrai lógica de divisão para service
```

### Branches

```
main        — produção
develop     — desenvolvimento
feat/xxx    — features
fix/xxx     — correções
```

---

## 8. Regras de Negócio Importantes

### `claimed: boolean` é OBRIGATÓRIO

```typescript
interface Participant {
  id: string;
  name: string;
  claimed: boolean;  // Nunca opcional!
}
```

- `claimed: true` → Participante entrou na mesa
- `claimed: false` → Aguardando entrar (pré-adicionado pelo host)

### Fluxo Zero-Login

1. Anfitrião cria mesa → entra com `claimed: true`
2. Convidados pré-adicionados → `claimed: false`
3. Convidado entra por código → reivindica assento (`claim`) ou entra como novo
4. Código da sala: 4 caracteres alfanuméricos (ex: `B4K9`)

### Conflito de Sala Ativa

Se usuário já está em uma mesa e tenta entrar em outra:
1. Mostrar modal de confirmação
2. Se confirmar: `leaveCurrentTable()` → limpar sessionStorage
3. Então permitir entrada na nova mesa


---

## 9. Ações Destrutivas — Confirmação Obrigatória

**Toda ação destrutiva ou irreversível DEVE exibir um alerta de confirmação antes de executar.**

Nunca execute uma ação destrutiva diretamente no clique. O usuário deve ter a oportunidade de cancelar.

### Ações que exigem confirmação

| Ação | Contexto |
|------|---------|
| Fechar a conta (mesa inteira) | Tela de Detalhes da Mesa |
| Fechar minha parte | Tela de Detalhes da Mesa |
| Excluir item da comanda | Tela de Detalhes da Mesa |
| Excluir item da lista de favoritos | Tela de Itens Salvos |
| Remover participante da mesa | Tela de Detalhes da Mesa |
| Sair da mesa atual | Modal de conflito de sala |

### Padrão de implementação

```typescript
// ✅ Correto — confirmação antes da ação
showDeleteConfirm = signal(false);
itemToDelete = signal<string | null>(null);

requestDelete(id: string): void {
  this.itemToDelete.set(id);
  this.showDeleteConfirm.set(true);
}

confirmDelete(): void {
  const id = this.itemToDelete();
  if (id) this.service.delete(id);
  this.showDeleteConfirm.set(false);
}

// ❌ Errado — ação direta no clique
deleteItem(id: string): void {
  this.service.delete(id); // sem confirmação
}
```

### Padrão visual do alerta

Usar o componente de modal global (`.modal-backdrop` + `.modal-card`) com:
- Título claro sobre o que será removido
- Texto explicativo do impacto
- Botão de cancelar à esquerda (outline)
- Botão de confirmar à direita (danger/vermelho ou primary)

```html
<!-- Exemplo -->
<div class="modal-backdrop" (click)="showDeleteConfirm.set(false)">
  <div class="modal-card" (click)="$event.stopPropagation()">
    <h2 class="modal-title">Remover item?</h2>
    <p class="modal-subtitle">
      "Batata Frita" será removido da comanda. Esta ação não pode ser desfeita.
    </p>
    <div class="modal-actions">
      <button class="btn-pill" (click)="showDeleteConfirm.set(false)">Cancelar</button>
      <button class="btn-pill btn-pill-danger" (click)="confirmDelete()">Remover</button>
    </div>
  </div>
</div>
```

### Exceção

Ações com **desfazer imediato** (tipo toast "Desfazer" em 5s) não precisam de modal de confirmação — mas essa UX ainda não está implementada no projeto.
