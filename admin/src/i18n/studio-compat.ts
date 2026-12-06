/** Older platform builds expose I18nStudio but not its optional bundled
 * dictionary. The component keeps its own localized fallback labels. */
export function optionalStudioMessages(module: object): Record<'zh-CN'|'en-US', Record<string,string>> {
  const exported: unknown = Reflect.get(module, 'studioMessages');
  function locale(key: string): Record<string,string> {
    if (!exported || typeof exported !== 'object') return {};
    const value: unknown = Reflect.get(exported,key);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string,string] =>
      typeof entry[1] === 'string' && entry[1].length <= 16000 &&
      entry[0].length <= 160 && /^[a-z][a-z0-9-]*(?:\.[a-z][a-zA-Z0-9_-]*)+$/.test(entry[0])));
  }
  return {'zh-CN':locale('zh-CN'),'en-US':locale('en-US')};
}
