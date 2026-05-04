function createStateDetector(patterns) {
    const compiledPatterns = patterns.map(p => ({
        raw: p,
        regex: new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    }));

    function isWaiting(title) {
        if (!title) return false;
        return compiledPatterns.some(p => p.regex.test(title));
    }

    return { isWaiting };
}

module.exports = { createStateDetector };