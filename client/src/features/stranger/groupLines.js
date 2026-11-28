/**
 * Mark runs of messages from the same side, so bubbles can stack tightly
 * and only the last one in a run shows the time.
 * System lines break a run.
 * @returns {{ line, isFirst: boolean, isLast: boolean }[]}
 */
export function groupLines(lines) {
    return lines.map((line, index) => {
        const previous = lines[index - 1];
        const next = lines[index + 1];
        return {
            line,
            isFirst: previous?.kind !== line.kind,
            isLast: next?.kind !== line.kind
        };
    });
}
