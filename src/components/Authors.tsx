/** Author list with the site owner's name in bold */
export default function Authors({ names = '' }: { names?: string }) {
  const authors = names.split(',').map(name => name.trim()).filter(Boolean);

  return authors.map((author, index) => (
    <span key={author}>
      {index > 0 && ', '}
      {author === 'Ella Henninger' ? <strong>{author}</strong> : author}
    </span>
  ));
}
