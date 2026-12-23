import { useEffect } from 'react';

interface SeoOptions {
  title: string;
  description?: string;
}

export function useSeo({ title, description }: SeoOptions) {
  useEffect(() => {
    document.title = title;

    const setMeta = (selector: string, content: string, attr: 'name' | 'property', key: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[property="og:title"]', title, 'property', 'og:title');
    setMeta('meta[name="twitter:title"]', title, 'name', 'twitter:title');

    if (description) {
      setMeta('meta[name="description"]', description, 'name', 'description');
      setMeta('meta[property="og:description"]', description, 'property', 'og:description');
      setMeta('meta[name="twitter:description"]', description, 'name', 'twitter:description');
    }
  }, [title, description]);
}
