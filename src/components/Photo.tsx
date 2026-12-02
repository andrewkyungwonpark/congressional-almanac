import { useEffect, useState } from 'react';
import type { Member } from '../types';
import { memberColor } from '../lib/parties';

// Official portraits mirrored by the @unitedstates project (good coverage for modern members).
const portraitUrl = (id: string) => `https://unitedstates.github.io/images/congress/225x275/${id}.jpg`;

// Wikipedia thumbnails as a fallback, mostly for historical members.
const wikiCache = new Map<string, Promise<string | null>>();
function wikipediaThumb(title: string): Promise<string | null> {
  let p = wikiCache.get(title);
  if (!p) {
    p = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j?.thumbnail?.source as string | undefined) ?? null)
      .catch(() => null);
    wikiCache.set(title, p);
  }
  return p;
}

interface Props {
  member: Member;
  size: 'sm' | 'lg';
}

export function Photo({ member, size }: Props) {
  const [src, setSrc] = useState<string | null>(portraitUrl(member.id));
  const [stage, setStage] = useState<'portrait' | 'wiki' | 'none'>('portrait');

  useEffect(() => {
    setSrc(portraitUrl(member.id));
    setStage('portrait');
  }, [member.id]);

  const onError = () => {
    if (stage === 'portrait' && member.wikipedia) {
      setStage('wiki');
      wikipediaThumb(member.wikipedia).then((url) => {
        if (url) setSrc(url);
        else { setSrc(null); setStage('none'); }
      });
    } else {
      setSrc(null);
      setStage('none');
    }
  };

  const initials = `${member.first[0] ?? ''}${member.last[0] ?? ''}`;
  return (
    <div className={`photo photo-${size}`} style={{ borderColor: memberColor(member) }}>
      {src ? (
        <img src={src} alt={`Portrait of ${member.name}`} onError={onError} loading="lazy" />
      ) : (
        <span className="photo-initials">{initials}</span>
      )}
    </div>
  );
}
