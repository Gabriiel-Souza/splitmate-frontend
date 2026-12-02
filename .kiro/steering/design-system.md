# Design System — SplitMate

> **Produto:** SplitMate (Mobile-First Web App / PWA)
> **Locale:** Português Brasileiro (`pt-BR`)
> **Viewport alvo:** `390x844px`
> **Filosofia:** Clareza financeira de alto contraste inspirada no iOS HIG. Combina `Space Grotesk` geométrico com `Inter` tabular, controles pill e divisórias estilo cupom fiscal.

---

## 1. Tokens de Cor

### 1.1 Base & Neutros

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-bg-100` | `#FFFFFF` | Background principal, cards, pills |
| `--color-neutrals-20` | `#F8F8F8` | Superfícies sutis, background de busca |
| `--color-neutrals-30` | `#EEEEEE` | Divisórias finas, caixas de ícones, chips não selecionados |
| `--color-neutrals-40` | `#DCDCDC` | Bordas de input, linhas pontilhadas do cupom, checkboxes vazios |
| `--color-neutrals-60` | `#A3A3A3` | Placeholders, estados desabilitados |
| `--color-neutrals-80` | `#6F6F6F` | Labels secundários, datas, legendas |
| `--color-neutrals-90` | `#5D5D5D` | Subtexto de consumo itemizado |
| `--color-neutrals-110` | `#292929` | Texto principal (body copy) |
| `--color-neutrals-120` | `#1E1E1E` | Headings, bordas de pill primário, ícones escuros |

### 1.2 Primária — Roxo (Ações, Filtros Ativos, Estrutura)

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-purple-10` | `#C6C4F6` | Bordas suaves, fim do gradiente backdrop |
| `--color-purple-20` | `#817CF7` | Acentos secundários, fim do gradiente modal |
| `--color-purple-30` | `#5852F2` | Cor primária da marca, chips ativos, bordas de card, segmented controls |

### 1.3 Secundária — Verde (Totais Financeiros, Confirmações)

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-green-10` | `#D6FBD2` | Badge positivo suave |
| `--color-green-20` | `#52D56A` | Fim do gradiente hero, toggle switch ativo |
| `--color-green-30` | `#22BA4D` | Valores totais (R$), checkboxes selecionados, ícones de confirmação |

### 1.4 Semânticas (Feedback)

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-red-30` | `#FF5449` | Cancelar, remover item, ícone ✕ |
| `--color-yellow-30` | `#EBE260` | Participante pendente (aguardando), badge com relógio 🕒 |

### 1.5 Gradientes

```css
/* Hero financeiro (card de gastos mensais) */
--gradient-hero: linear-gradient(135deg, #22BA4D 0%, #52D56A 100%);

/* Header de modal (fechar conta) */
--gradient-modal: linear-gradient(135deg, #5852F2 0%, #817CF7 100%);

/* Backdrop de tela cheia (resumo) */
--gradient-backdrop: linear-gradient(180deg, #5852F2 0%, #817CF7 45%, #C6C4F6 100%);
```

---

## 2. Tipografia

### 2.1 Famílias

| Uso | Família | Fallback |
|-----|---------|----------|
| Display, headings, valores monetários | `Space Grotesk` | `system-ui, sans-serif` |
| Body, controles, labels | `Inter` | `system-ui, sans-serif` |
| Ícones | `Material Symbols Outlined` | — |

### 2.2 Escala (iOS HIG-inspired)

| Estilo | Fonte | Tamanho | Peso | Uso |
|--------|-------|---------|------|-----|
| **Large Title** | Space Grotesk | 34px | Bold (700) | Total mensal hero, total pessoal em modal |
| **Title 1** | Space Grotesk | 28px | Bold (700) | Headers de tela (`Adicionar Item`, `Resumo`) |
| **Title 2** | Space Grotesk | 22px | Bold (700) | Saudação (`Olá, Gabriel!`), totais de mesa |
| **Title 3** | Space Grotesk | 20px | Bold (700) | Nome do estabelecimento no banner |
| **Headline** | Space Grotesk | 17px | SemiBold (600) | Headers de seção (`Últimas comandas`, `Seus Gastos`) |
| **Body** | Inter | 17px | Regular (400) / Medium (500) | Itens do cupom, nomes de participantes |
| **Callout** | Inter | 16px | Regular / Bold | Labels de pill button, perguntas de modal |
| **Subhead** | Inter | 15px | Regular / Bold | Labels de input (`*Nome:`), chips de filtro |
| **Footnote** | Inter | 13px | Regular / SemiBold | Datas, breakdown de consumo |
| **Caption 1** | Inter | 12px | Regular | Códigos de sala, texto auxiliar |

### 2.3 Valores Monetários

Sempre usar `font-variant-numeric: tabular-nums` para alinhamento correto em colunas.

```css
.currency {
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
}
```

---

## 3. Espaçamento

### 3.1 Escala Base (múltiplos de 4px)

```css
--spacing-1: 4px;
--spacing-2: 8px;
--spacing-3: 12px;
--spacing-4: 16px;
--spacing-5: 20px;
--spacing-6: 24px;
--spacing-8: 32px;
--spacing-10: 40px;
--spacing-12: 48px;
```

### 3.2 Uso Recomendado

| Contexto | Espaçamento |
|----------|-------------|
| Padding interno de cards | 16px a 24px |
| Gap entre itens de lista | 12px a 16px |
| Margem entre seções | 24px a 32px |
| Padding de botões | 12px vertical, 16px–20px horizontal |
| Padding de inputs | 12px |

---

## 4. Bordas & Sombras

### 4.1 Border Radius

```css
--radius-sm: 8px;       /* Inputs pequenos, badges */
--radius-md: 12px;      /* Badges maiores */
--radius-lg: 16px;      /* Cards, botões pill */
--radius-xl: 20px;      /* Cards hero, banners */
--radius-2xl: 24px;     /* Modais */
--radius-full: 9999px;  /* Avatares, chips circulares, pills */
```

### 4.2 Bordas

```css
/* Borda padrão de pill/card outline */
--border-pill: 1.5px solid var(--color-neutrals-120);

/* Borda ativa (roxo) */
--border-active: 1.5px solid var(--color-purple-30);

/* Linha pontilhada (cupom fiscal - entre item e valor) */
--border-dotted: 2px dotted var(--color-neutrals-40);

/* Linha tracejada (divisórias) */
--border-dashed: 1px dashed var(--color-neutrals-80);
```

### 4.3 Sombras

```css
--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
--shadow-card: 0 2px 8px rgba(0, 0, 0, 0.08);
--shadow-modal: 0 10px 25px rgba(0, 0, 0, 0.15);
```

---

## 5. Layout

### 5.1 Container Principal

```css
.app-container {
  max-width: 390px;
  margin: 0 auto;
  min-height: 100dvh;
  background: var(--color-bg-100);
}
```

### 5.2 Elementos Chave

| Elemento | Especificação |
|----------|---------------|
| Banner de foto (mesa ativa) | `height: 155px`, `border-radius: 0 0 20px 20px` |
| Card hero (gastos mensais) | `border-radius: 20px`, gradiente verde |
| Cards de lista | `border-radius: 16px`, borda roxa `1.5px` |
| Modal bottom sheet | `border-radius: 24px 24px 0 0` |
| Modal centralizado | `border-radius: 24px` |

---

## 6. Componentes Chave

### 6.1 Avatares

| Tamanho | Dimensão | Uso |
|---------|----------|-----|
| sm | 32px | Micro-avatares em itens do cupom |
| md | 36px–40px | Lista de participantes (seleção) |
| lg | 44px | Lista de gastos, ícones de categoria |
| xl | 64px | Avatar de grupo (4 quadrantes) |
| 2xl | 80px | Upload de foto (criar mesa) |

### 6.2 Indicadores de Status (Participante)

| Estado | Visual |
|--------|--------|
| Não selecionado | Círculo vazio `#DCDCDC` ou ícone `+` cinza |
| Selecionado/Confirmado | Círculo `#22BA4D` com `✓` branco |
| Pendente (aguardando) | Círculo `#EBE260` com ícone de relógio |

### 6.3 Pills & Botões

| Tipo | Especificação |
|------|---------------|
| Pill outline (primário) | `1.5px solid #1E1E1E`, `radius: 16px`, fundo branco |
| Pill filled (ação) | `background: #5852F2`, `color: white`, `radius: 16px` |
| Pill filtro inativo | `background: #EEEEEE`, `color: #1E1E1E` |
| Pill filtro ativo | `background: #5852F2`, `color: white` |

### 6.4 Toggle Switch

| Estado | Cor |
|--------|-----|
| Inativo | `#DCDCDC` |
| Ativo | `#52D56A` (verde) |
| Dimensões | 48px × 28px, thumb 24px |

### 6.5 Código da Sala

- **Formato:** 4 caracteres alfanuméricos (ex: `B4K9`)
- **Estilo light (fundo escuro):** Pill translúcido com backdrop blur, texto branco
- **Estilo default (fundo claro):** `background: #EEEEEE`, texto escuro
- **Ícone:** `content_copy` → `check` ao copiar

---

## 7. Padrões de UI

### 7.1 Cupom Fiscal (Receipt)

```
3x  Dadinho de tapioca .............. R$ 89,70
    Dividido: [G] [D] [V]
```

- Linha pontilhada (`dotted`) entre nome e valor
- Micro-avatares (iniciais) indicando quem dividiu
- Valores com `tabular-nums`

### 7.2 Seleção de Participantes

| Estado | Visual |
|--------|--------|
| Não selecionado | Círculo vazio `#DCDCDC` ou `+` |
| Selecionado | Círculo `#22BA4D` com `✓` branco |
| Pendente | Círculo `#EBE260` com relógio |

### 7.3 Filtro de Participante (Dropdown)

| Estado | Visual |
|--------|--------|
| Neutro ("Todos") | `background: #EEEEEE`, `color: #1E1E1E`, ícone `▾` |
| Ativo (nome) | `background: #5852F2`, `color: white`, ícone `▾` |

### 7.4 Preview de Divisão (Add Item)

```
┌─────────────────────────────────────────┐
│  Dividido por 2: R$ 14,50 / pessoa      │
└─────────────────────────────────────────┘
```

- Background: `#F8F8F8`
- Border radius: pill (`radius-full`)
- Texto: Footnote, cor secundária

---

## 8. Animações & Transições

```css
--transition-fast: 150ms ease;
--transition-base: 200ms ease;
--transition-slow: 300ms ease;
```

| Contexto | Duração |
|----------|---------|
| Hover em botões | fast (150ms) |
| Toggle switch | fast (150ms) |
| Abertura de modal | base (200ms) |
| Transição de tela | slow (300ms) |
