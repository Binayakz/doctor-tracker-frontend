export const initials = (name: string) => name
    .replace(/^Dr\.\s*/, '')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
const palette = ['lavender', 'mint', 'peach', 'blue', 'rose', 'sand'];
export const avatarTone = (text: string) => {
    const characterTotal = text.split('').reduce((total, character) => {
        return total + character.charCodeAt(0);
    }, 0);

    return palette[characterTotal % palette.length];
};

export const humanDate = (date: string) => new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

export const greeting = () => new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
