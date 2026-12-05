import { Lexer, type Token, type Tokens } from 'marked';

export function manuscriptInline(source: string) {
  return Lexer.lexInline(source, { gfm: false });
}

export function manuscriptEmphasis(token: Token): Tokens.Strong | Tokens.Em | undefined {
  return token.type === 'strong' || token.type === 'em' ? token as Tokens.Strong | Tokens.Em : undefined;
}

export function manuscriptUnescape(value: string) {
  return value.replace(/\\([\\`*_[\]<>|])/g, '$1');
}
