/**
 * Farhan Parts - Price Formatting & Number Utilities
 */

// Format number with thousand separator (Persian/Arabic numerals)
function formatPrice(num) {
  if (!num && num !== 0) return '';
  const n = parseInt(num);
  if (isNaN(n)) return num;
  return n.toLocaleString('fa-IR');
}

// Parse formatted price string back to number
function parsePrice(str) {
  if (!str) return '';
  return str.toString().replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
                         .replace(/[,\u066C]/g, '').trim();
}

// Apply thousand separator to input field (on input event)
function applyThousandSeparator(input) {
  input.addEventListener('input', function(e) {
    const cursorPos = this.selectionStart;
    const oldLength = this.value.length;
    const value = parsePrice(this.value);
    
    if (!value || isNaN(parseInt(value))) return;
    
    const formatted = formatPrice(parseInt(value));
    this.value = formatted;
    
    // Adjust cursor position after formatting
    const newLength = this.value.length;
    const diff = newLength - oldLength;
    this.setSelectionRange(cursorPos + diff, cursorPos + diff);
  });
}

// Apply to all price inputs on page
function initPriceInputs() {
  document.querySelectorAll('.price-input, input[type="text"][data-price], input.price-field').forEach(el => {
    applyThousandSeparator(el);
  });
}

// Format currency display
function formatCurrency(amount, symbol = 'تومان') {
  return formatPrice(amount) + ' ' + symbol;
}

// Persian numerals conversion
function toPersianNum(num) {
  const persianDigits = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return num.toString().replace(/\d/g, d => persianDigits[d]);
}
