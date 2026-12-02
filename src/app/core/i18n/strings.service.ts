import { Injectable, signal, computed } from '@angular/core';
import ptBR from './pt-BR.json';

export type Locale = 'pt-BR';

/**
 * Serviço de internacionalização
 * Gerencia strings de UI com suporte a interpolação de parâmetros
 * 
 * Uso:
 * ```typescript
 * strings = inject(StringsService);
 * 
 * // No template
 * {{ strings.get('home.greeting', { name: 'Gabriel' }) }}
 * // => "Olá, Gabriel!"
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class StringsService {
  private currentLocale = signal<Locale>('pt-BR');
  private translations = signal<Record<string, any>>(ptBR);

  /**
   * Locale atual
   */
  locale = computed(() => this.currentLocale());

  /**
   * Obtém uma string traduzida por chave
   * 
   * @param key Chave no formato "section.subsection.key" (ex: "home.greeting")
   * @param params Parâmetros para interpolação (ex: { name: 'Gabriel' })
   * @returns String traduzida ou a própria chave se não encontrada
   * 
   * @example
   * strings.get('home.greeting', { name: 'Gabriel' })
   * // => "Olá, Gabriel!"
   * 
   * strings.get('addItem.splitPreview', { count: '2', value: 'R$ 14,50' })
   * // => "Dividido por 2 pessoas: R$ 14,50 / pessoa"
   */
  get(key: string, params?: Record<string, string | number>): string {
    const keys = key.split('.');
    let value: any = this.translations();

    for (const k of keys) {
      if (value === undefined || value === null) {
        console.warn(`[StringsService] Chave não encontrada: ${key}`);
        return key;
      }
      value = value[k];
    }

    if (typeof value !== 'string') {
      console.warn(`[StringsService] Valor não é string para chave: ${key}`);
      return key;
    }

    // Interpolação de parâmetros: {{param}} => valor
    if (params) {
      return value.replace(/\{\{(\w+)\}\}/g, (_, paramKey) => {
        const paramValue = params[paramKey];
        if (paramValue === undefined) {
          console.warn(`[StringsService] Parâmetro não fornecido: ${paramKey} para chave: ${key}`);
          return `{{${paramKey}}}`;
        }
        return String(paramValue);
      });
    }

    return value;
  }

  /**
   * Atalho para obter todas as strings de uma seção
   * Útil para pegar várias strings de uma vez
   * 
   * @example
   * const home = strings.section('home');
   * // home.greeting, home.newTable, etc.
   */
  section<T = Record<string, string>>(sectionKey: string): T {
    const keys = sectionKey.split('.');
    let value: any = this.translations();

    for (const k of keys) {
      if (value === undefined || value === null) {
        return {} as T;
      }
      value = value[k];
    }

    return (value || {}) as T;
  }

  /**
   * Muda o locale atual
   * Para uso futuro quando adicionar mais idiomas
   */
  async setLocale(locale: Locale): Promise<void> {
    if (locale === this.currentLocale()) return;

    try {
      let translations: Record<string, any>;

      switch (locale) {
        case 'pt-BR':
          translations = (await import('./pt-BR.json')).default;
          break;
        // Adicionar novos idiomas aqui:
        // case 'en-US':
        //   translations = (await import('./en-US.json')).default;
        //   break;
        default:
          console.warn(`[StringsService] Locale não suportado: ${locale}`);
          return;
      }

      this.translations.set(translations);
      this.currentLocale.set(locale);
    } catch (error) {
      console.error(`[StringsService] Erro ao carregar locale: ${locale}`, error);
    }
  }

  /**
   * Verifica se uma chave existe
   */
  has(key: string): boolean {
    const keys = key.split('.');
    let value: any = this.translations();

    for (const k of keys) {
      if (value === undefined || value === null) {
        return false;
      }
      value = value[k];
    }

    return typeof value === 'string';
  }
}
