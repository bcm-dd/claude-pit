/**
 * Merchant Matcher - Maps sender email addresses to known merchants
 */

// Known merchants database
const KNOWN_MERCHANTS = {
  'spotify.com': {
    name: 'Spotify',
    displayName: 'Spotify',
    icon: '/icons/spotify.svg',
    category: 'entertainment',
    senders: ['no-reply@spotify.com', 'noreply@spotify.com']
  },
  'netflix.com': {
    name: 'Netflix',
    displayName: 'Netflix',
    icon: '/icons/netflix.svg',
    category: 'entertainment',
    senders: ['info@account.netflix.com', 'info@mailer.netflix.com']
  },
  'apple.com': {
    name: 'Apple',
    displayName: 'Apple',
    icon: '/icons/apple.svg',
    category: 'software',
    senders: ['no_reply@email.apple.com', 'appleid@id.apple.com']
  },
  'amazon.com': {
    name: 'Amazon',
    displayName: 'Amazon Prime',
    icon: '/icons/amazon.svg',
    category: 'shopping',
    senders: ['auto-confirm@amazon.com', 'digital-no-reply@amazon.com', 'ship-confirm@amazon.com']
  },
  'hulu.com': {
    name: 'Hulu',
    displayName: 'Hulu',
    icon: '/icons/hulu.svg',
    category: 'entertainment',
    senders: ['hulu@hulumail.com', 'support@hulu.com']
  },
  'disneyplus.com': {
    name: 'Disney+',
    displayName: 'Disney+',
    icon: '/icons/disneyplus.svg',
    category: 'entertainment',
    senders: ['disneyplus@mail.disneyplus.com']
  },
  'hbomax.com': {
    name: 'HBO Max',
    displayName: 'Max',
    icon: '/icons/max.svg',
    category: 'entertainment',
    senders: ['noreply@mail.hbomax.com', 'noreply@mail.max.com']
  },
  'youtube.com': {
    name: 'YouTube',
    displayName: 'YouTube Premium',
    icon: '/icons/youtube.svg',
    category: 'entertainment',
    senders: ['noreply-purchases@youtube.com']
  },
  'dropbox.com': {
    name: 'Dropbox',
    displayName: 'Dropbox',
    icon: '/icons/dropbox.svg',
    category: 'software',
    senders: ['no-reply@dropbox.com', 'no-reply@dropboxmail.com']
  },
  'github.com': {
    name: 'GitHub',
    displayName: 'GitHub',
    icon: '/icons/github.svg',
    category: 'software',
    senders: ['noreply@github.com', 'support@github.com']
  },
  'notion.so': {
    name: 'Notion',
    displayName: 'Notion',
    icon: '/icons/notion.svg',
    category: 'software',
    senders: ['team@makenotion.com', 'notify@mail.notion.so']
  },
  'figma.com': {
    name: 'Figma',
    displayName: 'Figma',
    icon: '/icons/figma.svg',
    category: 'software',
    senders: ['noreply@figma.com', 'billing@figma.com']
  },
  'slack.com': {
    name: 'Slack',
    displayName: 'Slack',
    icon: '/icons/slack.svg',
    category: 'software',
    senders: ['no-reply@slack.com', 'feedback@slack.com']
  },
  'zoom.us': {
    name: 'Zoom',
    displayName: 'Zoom',
    icon: '/icons/zoom.svg',
    category: 'software',
    senders: ['noreply@zoom.us', 'no-reply@zoom.us']
  },
  'adobe.com': {
    name: 'Adobe',
    displayName: 'Adobe Creative Cloud',
    icon: '/icons/adobe.svg',
    category: 'software',
    senders: ['mail@mail.adobe.com', 'message@adobe.com']
  },
  'microsoft.com': {
    name: 'Microsoft',
    displayName: 'Microsoft 365',
    icon: '/icons/microsoft.svg',
    category: 'software',
    senders: ['microsoft-noreply@microsoft.com', 'msa@communication.microsoft.com']
  },
  'google.com': {
    name: 'Google',
    displayName: 'Google One',
    icon: '/icons/google.svg',
    category: 'software',
    senders: ['googleplay-noreply@google.com', 'noreply-purchases@google.com']
  },
  'openai.com': {
    name: 'OpenAI',
    displayName: 'ChatGPT Plus',
    icon: '/icons/openai.svg',
    category: 'software',
    senders: ['noreply@tm.openai.com', 'noreply@email.openai.com']
  },
  'anthropic.com': {
    name: 'Anthropic',
    displayName: 'Claude Pro',
    icon: '/icons/anthropic.svg',
    category: 'software',
    senders: ['noreply@anthropic.com', 'billing@anthropic.com']
  },
  'nytimes.com': {
    name: 'NY Times',
    displayName: 'New York Times',
    icon: '/icons/nytimes.svg',
    category: 'news',
    senders: ['nytdirect@nytimes.com', 'info@email.nytimes.com']
  },
  'washingtonpost.com': {
    name: 'Washington Post',
    displayName: 'Washington Post',
    icon: '/icons/wapo.svg',
    category: 'news',
    senders: ['washingtonpost@email.washingtonpost.com']
  },
  'gym': {
    name: 'Planet Fitness',
    displayName: 'Planet Fitness',
    icon: '/icons/planetfitness.svg',
    category: 'fitness',
    senders: ['noreply@planetfitness.com']
  }
};

// Build sender lookup map for fast matching
const SENDER_TO_MERCHANT = new Map();
for (const [domain, merchant] of Object.entries(KNOWN_MERCHANTS)) {
  for (const sender of merchant.senders) {
    SENDER_TO_MERCHANT.set(sender.toLowerCase(), { domain, ...merchant });
  }
}

/**
 * Extract domain from email address
 * @param {string} email - Email address
 * @returns {string} Domain portion
 */
function extractDomain(email) {
  if (!email) return '';
  const match = email.match(/@([^>]+)/);
  return match ? match[1].toLowerCase() : '';
}

/**
 * Clean email address (remove display name, angle brackets)
 * @param {string} fromAddress - Raw from address
 * @returns {string} Clean email address
 */
function cleanEmailAddress(fromAddress) {
  if (!fromAddress) return '';
  // Handle "Display Name <email@domain.com>" format
  const match = fromAddress.match(/<([^>]+)>/);
  if (match) return match[1].toLowerCase();
  return fromAddress.toLowerCase().trim();
}

/**
 * Match sender email to a known merchant
 * @param {string} fromAddress - Email from address
 * @returns {Object} Merchant info or fallback
 */
export function matchMerchant(fromAddress) {
  const cleanedEmail = cleanEmailAddress(fromAddress);

  // Direct sender match (highest confidence)
  if (SENDER_TO_MERCHANT.has(cleanedEmail)) {
    const merchant = SENDER_TO_MERCHANT.get(cleanedEmail);
    return {
      ...merchant,
      confidence: 1.0,
      matchType: 'exact_sender'
    };
  }

  // Domain match (medium confidence)
  const domain = extractDomain(cleanedEmail);
  if (domain && KNOWN_MERCHANTS[domain]) {
    const merchant = KNOWN_MERCHANTS[domain];
    return {
      domain,
      ...merchant,
      confidence: 0.8,
      matchType: 'domain'
    };
  }

  // Partial domain match (lower confidence)
  for (const [knownDomain, merchant] of Object.entries(KNOWN_MERCHANTS)) {
    if (domain.includes(knownDomain) || knownDomain.includes(domain)) {
      return {
        domain: knownDomain,
        ...merchant,
        confidence: 0.6,
        matchType: 'partial_domain'
      };
    }
  }

  // Unknown merchant - fallback to domain-based name
  return {
    name: formatDomainAsName(domain),
    displayName: formatDomainAsName(domain),
    domain: domain,
    category: 'unknown',
    confidence: 0.3,
    matchType: 'unknown'
  };
}

/**
 * Format domain as a display name
 * @param {string} domain - Domain name
 * @returns {string} Formatted name
 */
function formatDomainAsName(domain) {
  if (!domain) return 'Unknown';
  // Remove common prefixes/suffixes
  let name = domain
    .replace(/^(mail\.|email\.|billing\.|noreply\.|no-reply\.)/, '')
    .replace(/\.(com|org|net|io|co)$/, '');
  // Capitalize first letter
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Add a new merchant to the database
 * @param {Object} merchantData - Merchant configuration
 */
export function addMerchant(merchantData) {
  const { domain, name, displayName, icon, category, senders } = merchantData;

  KNOWN_MERCHANTS[domain] = {
    name,
    displayName: displayName || name,
    icon: icon || `/icons/${domain.replace('.', '')}.svg`,
    category: category || 'unknown',
    senders: senders || []
  };

  // Update sender lookup
  for (const sender of senders || []) {
    SENDER_TO_MERCHANT.set(sender.toLowerCase(), { domain, ...KNOWN_MERCHANTS[domain] });
  }
}

/**
 * Get all known merchants
 * @returns {Object} All merchants
 */
export function getAllMerchants() {
  return { ...KNOWN_MERCHANTS };
}

/**
 * Check if a domain is known
 * @param {string} domain - Domain to check
 * @returns {boolean}
 */
export function isKnownMerchant(domain) {
  return domain in KNOWN_MERCHANTS;
}

export default {
  matchMerchant,
  addMerchant,
  getAllMerchants,
  isKnownMerchant
};
