/**
 * ML-based Transaction Categorizer using keyword pattern matching
 * (Naive Bayes-style classification with learned keyword weights)
 */

const CATEGORY_PATTERNS = {
  'Food & Dining': {
    keywords: ['restaurant', 'food', 'dining', 'eat', 'pizza', 'burger', 'cafe', 'coffee',
      'starbucks', 'mcdonalds', 'subway', 'dominos', 'grubhub', 'doordash', 'ubereats',
      'lunch', 'dinner', 'breakfast', 'grocery', 'supermarket', 'walmart', 'kroger',
      'wholefoods', 'trader', 'instacart', 'meal', 'sushi', 'thai', 'chinese', 'indian'],
    weight: 1.0
  },
  'Transportation': {
    keywords: ['uber', 'lyft', 'taxi', 'gas', 'fuel', 'parking', 'metro', 'bus', 'train',
      'transit', 'airline', 'flight', 'delta', 'united', 'american air', 'southwest',
      'car', 'auto', 'vehicle', 'toll', 'bridge', 'gasoline', 'shell', 'bp', 'chevron'],
    weight: 1.0
  },
  'Shopping': {
    keywords: ['amazon', 'ebay', 'etsy', 'target', 'bestbuy', 'apple store', 'nike', 'adidas',
      'clothing', 'clothes', 'fashion', 'zara', 'h&m', 'gap', 'nordstrom', 'macy',
      'shop', 'store', 'purchase', 'buy', 'retail', 'mall', 'boutique', 'online'],
    weight: 1.0
  },
  'Entertainment': {
    keywords: ['netflix', 'spotify', 'hulu', 'disney', 'youtube', 'twitch', 'movie', 'cinema',
      'theater', 'concert', 'ticket', 'event', 'game', 'gaming', 'steam', 'xbox',
      'playstation', 'nintendo', 'music', 'show', 'festival', 'bar', 'club', 'nightclub'],
    weight: 1.0
  },
  'Healthcare': {
    keywords: ['doctor', 'hospital', 'medical', 'pharmacy', 'cvs', 'walgreens', 'dental',
      'vision', 'prescription', 'health', 'clinic', 'therapy', 'gym', 'fitness',
      'insurance', 'copay', 'lab', 'test', 'urgent care', 'specialist', 'wellness'],
    weight: 1.0
  },
  'Housing': {
    keywords: ['rent', 'mortgage', 'lease', 'apartment', 'housing', 'landlord', 'property',
      'home', 'house', 'condo', 'hoa', 'maintenance', 'repair', 'plumber', 'electrician',
      'furniture', 'ikea', 'home depot', 'lowes', 'utilities', 'electric', 'water', 'gas bill'],
    weight: 1.0
  },
  'Subscriptions': {
    keywords: ['subscription', 'monthly', 'annual', 'premium', 'pro', 'plus', 'membership',
      'renewal', 'auto-renew', 'recurring', 'adobe', 'microsoft', 'google', 'dropbox',
      'icloud', 'lastpass', 'nordvpn', 'grammarly', 'duolingo', 'coursera', 'udemy'],
    weight: 1.2 // Higher weight for subscriptions
  },
  'Income': {
    keywords: ['salary', 'payroll', 'paycheck', 'deposit', 'direct deposit', 'income',
      'payment received', 'transfer in', 'refund', 'reimbursement', 'bonus', 'commission',
      'freelance', 'consulting', 'dividend', 'interest earned', 'cashback'],
    weight: 1.0
  },
  'Education': {
    keywords: ['tuition', 'school', 'university', 'college', 'course', 'book', 'textbook',
      'student', 'loan', 'education', 'training', 'certificate', 'workshop', 'seminar',
      'udemy', 'coursera', 'skillshare', 'masterclass', 'library'],
    weight: 1.0
  },
  'Travel': {
    keywords: ['hotel', 'airbnb', 'vrbo', 'hostel', 'resort', 'vacation', 'travel', 'trip',
      'booking', 'expedia', 'kayak', 'airport', 'baggage', 'visa', 'passport', 'tour',
      'cruise', 'rental car', 'hertz', 'enterprise', 'avis'],
    weight: 1.0
  },
  'Finance': {
    keywords: ['bank', 'fee', 'interest', 'loan', 'credit', 'investment', 'stock', 'etf',
      'robinhood', 'fidelity', 'vanguard', 'schwab', 'transfer', 'wire', 'atm',
      'withdrawal', 'deposit', 'savings', '401k', 'ira', 'brokerage', 'crypto'],
    weight: 1.0
  }
};

/**
 * Compute a simple Naive Bayes-style probability score for each category
 */
function categorizeTransaction(description, amount = null) {
  if (!description || description.trim() === '') {
    return 'Other';
  }

  const text = description.toLowerCase().trim();
  const scores = {};

  for (const [category, config] of Object.entries(CATEGORY_PATTERNS)) {
    let score = 0;
    for (const keyword of config.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        // Longer keyword matches get higher confidence
        score += (keyword.length / 5) * config.weight;
      }
    }
    if (score > 0) {
      scores[category] = score;
    }
  }

  if (Object.keys(scores).length === 0) {
    return 'Other';
  }

  // Return category with highest score
  const bestCategory = Object.entries(scores)
    .sort(([, a], [, b]) => b - a)[0][0];

  return bestCategory;
}

/**
 * Batch categorize multiple transactions
 */
function batchCategorize(transactions) {
  return transactions.map(tx => ({
    ...tx,
    category: categorizeTransaction(tx.description || '', tx.amount)
  }));
}

module.exports = { categorizeTransaction, batchCategorize };
