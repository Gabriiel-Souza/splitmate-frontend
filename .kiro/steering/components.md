# Componentes UI — SplitMate

Catálogo de componentes reutilizáveis. Cada componente segue o design system e as convenções do projeto.

**Referência de telas:** `/refs/screens/`

---

## 1. Button

Botões pill com variantes e tamanhos.

### Variantes

| Variante | Visual | Uso |
|----------|--------|-----|
| `primary` | `bg: #5852F2`, `text: white` | Ações principais (Adicionar Item, Continuar) |
| `secondary` | `bg: #EEEEEE`, `text: #1E1E1E` | Ações secundárias |
| `outline` | `border: 1.5px solid #1E1E1E`, `bg: white` | CTAs de destaque (Nova mesa, Fechar Conta) |
| `ghost` | `bg: transparent`, `text: #5852F2` | Links, ações terciárias |
| `danger` | `bg: #FF5449`, `text: white` | Ações destrutivas |

### Tamanhos

| Tamanho | Padding | Font Size |
|---------|---------|-----------|
| `sm` | 8px 12px | 15px |
| `md` | 12px 20px | 16px |
| `lg` | 16px 24px | 17px |

### Props

```typescript
variant = input<'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'>('primary');
size = input<'sm' | 'md' | 'lg'>('md');
icon = input<string>('');  // Material Symbol name
disabled = input(false);
```

---

## 2. Avatar

Avatar circular com iniciais ou foto, opcionalmente com indicador de status.

### Tamanhos

| Tamanho | Dimensão | Uso |
|---------|----------|-----|
| `sm` | 32px | Micro-avatares em itens do cupom |
| `md` | 40px | Lista de participantes |
| `lg` | 48px | Lista de gastos |
| `xl` | 64px | Avatar de grupo |
| `2xl` | 80px | Upload de foto |

### Status

| Status | Visual |
|--------|--------|
| `none` | Sem indicador |
| `confirmed` | Bolinha verde com ✓ |
| `pending` | Bolinha amarela com relógio |
| `available` | Bolinha cinza com + |

### Props

```typescript
name = input.required<string>();
photo = input<string>('');
size = input<'sm' | 'md' | 'lg' | 'xl' | '2xl'>('md');
status = input<'none' | 'confirmed' | 'pending' | 'available'>('none');
showRing = input(false);  // Borda roxa (filtro ativo)
```

---

## 3. AvatarStack

Avatares sobrepostos (ex: participantes da mesa).

### Props

```typescript
users = input.required<{ name: string; photo?: string }[]>();
size = input<'sm' | 'md' | 'lg'>('md');
maxVisible = input(4);  // Mostra "+N" se exceder
```

### Estilo

- Sobreposição: `-12px` entre avatares
- Borda branca de `2px` em cada avatar
- Badge `+N` se houver mais que `maxVisible`

---

## 4. Card

Container com variantes visuais.

### Variantes

| Variante | Visual |
|----------|--------|
| `default` | `bg: white`, `shadow-card` |
| `outlined` | `bg: white`, `border: 1.5px solid #5852F2` |
| `hero` | `gradient-hero` (verde), `radius: 20px` |

### Props

```typescript
variant = input<'default' | 'outlined' | 'hero'>('default');
```

---

## 5. Input

Campo de texto com label e estados.

### Props

```typescript
label = input<string>('');
placeholder = input<string>('');
type = input<string>('text');
icon = input<string>('');  // Ícone à esquerda
hint = input<string>('');
error = input<string>('');
required = input(false);
disabled = input(false);
```

### Estilo

- Border: `1.5px solid #DCDCDC`
- Border focus: `#5852F2`
- Border error: `#FF5449`
- Border radius: `16px`
- Padding: `12px 16px`

---

## 6. CurrencyInput

Input especializado para valores monetários.

- Exibe formatado: `R$ 19,90`
- Armazena em centavos: `1990`
- Prefixo `R$` fixo à esquerda
- `inputmode="decimal"` para teclado numérico

### Props

```typescript
label = input<string>('');
placeholder = input('0,00');
error = input<string>('');
required = input(false);
// Value é number (centavos)
```

---

## 7. Badge

Indicadores de status e contagem.

### Variantes

| Variante | Cores |
|----------|-------|
| `default` | `bg: #EEEEEE`, `text: #292929` |
| `success` | `bg: #D6FBD2`, `text: #22BA4D` |
| `warning` | `bg: rgba(EBE260, 0.3)`, `text: #292929` |
| `error` | `bg: rgba(FF5449, 0.15)`, `text: #FF5449` |
| `info` | `bg: #C6C4F6`, `text: #5852F2` |

### Props

```typescript
variant = input<'default' | 'success' | 'warning' | 'error' | 'info'>('default');
icon = input<string>('');
dot = input(false);  // Bolinha colorida antes do texto
```

---

## 8. ToggleSwitch

Switch para ligar/desligar (ex: Taxa de Serviço).

### Estados

| Estado | Cor |
|--------|-----|
| Off | `#DCDCDC` |
| On | `#52D56A` |

### Props

```typescript
label = input<string>('');
disabled = input(false);
// Implementa ControlValueAccessor
```

### Dimensões

- Track: 48px × 28px
- Thumb: 24px

---

## 9. SegmentedControl

Tabs pill (ex: Todos / Adicionados).

### Props

```typescript
options = input.required<{ value: string; label: string; count?: number }[]>();
value = input<string>('');
change = output<string>();
```

### Estilo

- Border: `1.5px solid #5852F2`
- Ativo: `bg: #5852F2`, `text: white`
- Inativo: `bg: white`, `text: #5852F2`
- Border radius: `full` (pill)

---

## 10. RoomCode

Exibição do código da sala com botão de copiar.

### Variantes

| Variante | Uso |
|----------|-----|
| `default` | Fundo claro (`#EEEEEE`) |
| `light` | Fundo escuro (translúcido com blur) |

### Props

```typescript
code = input.required<string>();
variant = input<'default' | 'light'>('default');
```

### Comportamento

- Click copia para clipboard
- Ícone muda de `content_copy` para `check` por 2s

---

## 11. ReceiptItem

Linha do cupom fiscal estilo recibo.

```
3x  Dadinho de tapioca .............. R$ 89,70
    Dividido: [G] [D] [V]
```

### Props

```typescript
quantity = input.required<string>();  // "3x", "1/3x"
name = input.required<string>();
priceCents = input.required<number>();
participants = input<{ id: string; name: string; initial: string }[]>([]);
shareInfo = input<string>('');  // "sua cota: R$ 9,97"
onlyLabel = input<string>('');  // Para itens de apenas 1 pessoa
```

---

## 12. Modal

Modal bottom sheet ou centralizado.

### Props

```typescript
isOpen = input.required<boolean>();
showCloseButton = input(true);
closeOnOverlay = input(true);
gradient = input(false);  // Header com gradient roxo
hasFooter = input(false);
close = output<void>();
```

### Slots

```html
<app-modal [isOpen]="true" [gradient]="true" [hasFooter]="true">
  <div slot="header">Seu Total: R$ 65,30</div>
  
  <!-- Conteúdo principal -->
  <p>Deseja fechar a conta agora?</p>
  
  <div slot="footer">
    <app-button variant="outline">Não</app-button>
    <app-button variant="primary">Sim</app-button>
  </div>
</app-modal>
```

---

## 13. QuantityStepper

Controle de quantidade (`- 1 +`).

### Props

```typescript
value = input(1);
min = input(1);
max = input(99);
change = output<number>();
```

### Estilo

- Container pill com borda
- Botões `-` e `+` nas extremidades
- Número centralizado

---

## 14. ParticipantRow

Linha de participante com avatar e checkbox.

### Props

```typescript
participant = input.required<Participant>();
selected = input(false);
showStatus = input(true);  // Mostra "Confirmado", "Pendente", etc.
isCurrentUser = input(false);  // Adiciona "(eu)" ao nome
selectionChange = output<boolean>();
```

---

## 15. PhotoBanner

Banner com foto de fundo, overlay escuro e conteúdo sobreposto.

### Props

```typescript
photo = input<string>('');
height = input('155px');
```

### Slots

```html
<app-photo-banner [photo]="venuePhoto">
  <div slot="top-left">
    <button class="back-btn">←</button>
  </div>
  <div slot="top-right">
    <app-room-code [code]="'B4K9'" variant="light" />
  </div>
  <div slot="content">
    <h2>Bar do Zé</h2>
    <p>Sáb, 28/03/2024</p>
  </div>
  <div slot="bottom-right">
    <app-avatar-stack [users]="participants" />
  </div>
</app-photo-banner>
```

---

## 16. SplitPreview

Preview de divisão em tempo real.

```
┌─────────────────────────────────────────┐
│  Dividido por 2: R$ 14,50 / pessoa      │
└─────────────────────────────────────────┘
```

### Props

```typescript
totalCents = input.required<number>();
splitCount = input.required<number>();
```

---

## 17. FilterDropdown

Dropdown de filtro por participante.

### Props

```typescript
options = input.required<{ value: string; label: string }[]>();
value = input<string>('all');
change = output<string>();
```

### Estados

| Estado | Visual |
|--------|--------|
| Neutro ("Todos") | `bg: #EEEEEE`, `text: #1E1E1E` |
| Ativo (nome) | `bg: #5852F2`, `text: white` |
