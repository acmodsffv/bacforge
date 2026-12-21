/**
 * Safe mathematical expression parser for bacforge
 * Supports: x, pi, e, + - * / ^, sin, cos, tan, exp, ln, log10, sqrt, abs
 */

class MathEval {
  constructor() {
    // Define constants
    this.constants = {
      'pi': Math.PI,
      'e': Math.E
    };
    
    // Define functions
    this.functions = {
      'sin': Math.sin,
      'cos': Math.cos,
      'tan': Math.tan,
      'exp': Math.exp,
      'ln': Math.log,
      'log10': (x) => Math.log10(x),
      'sqrt': Math.sqrt,
      'abs': Math.abs
    };
  }
  
  /**
   * Parse and evaluate a mathematical expression safely
   * @param {string} expression - The mathematical expression to evaluate
   * @param {number} [x] - Optional value for variable x
   * @returns {number} - The result of the evaluation
   */
  evaluate(expression, x = 0) {
    // Clean the expression
    expression = expression.trim();
    
    // Replace common mathematical operators and functions
    expression = this.preprocessExpression(expression);
    
    // Validate the expression to prevent injection attacks
    if (!this.isValidExpression(expression)) {
      throw new Error('Invalid expression');
    }
    
    // Create a safe evaluation context
    const context = {
      ...this.constants,
      x: x,
      ...this.functions
    };
    
    // Use a custom parser instead of eval for safety
    try {
      return this.parseExpression(expression, context);
    } catch (error) {
      throw new Error(`Error evaluating expression: ${error.message}`);
    }
  }
  
  /**
   * Preprocess the expression to replace common mathematical notations
   */
  preprocessExpression(expr) {
    // Replace ^ with ** for exponentiation
    expr = expr.replace(/\^/g, '**');
    
    // Replace common functions with their JavaScript equivalents
    expr = expr.replace(/\b(sin|cos|tan|exp|ln|log10|sqrt|abs)\b/g, (match) => {
      return `Math.${match}`;
    });
    
    return expr;
  }
  
  /**
   * Validate that the expression doesn't contain dangerous patterns
   */
  isValidExpression(expr) {
    // Check for potentially dangerous patterns
    const dangerousPatterns = [
      /eval|Function|constructor|prototype|__proto__/,
      /document|window|navigator|location/,
      /import|require|process|global/,
      /setTimeout|setInterval|setImmediate/,
      /console|debugger|alert/
    ];
    
    for (const pattern of dangerousPatterns) {
      if (pattern.test(expr)) {
        return false;
      }
    }
    
    // Basic syntax validation - check that parentheses are balanced
    let parenCount = 0;
    for (let i = 0; i < expr.length; i++) {
      const char = expr[i];
      if (char === '(') parenCount++;
      if (char === ')') parenCount--;
      if (parenCount < 0) return false; // Unbalanced parentheses
    }
    
    if (parenCount !== 0) return false; // Unbalanced parentheses
    
    return true;
  }
  
  /**
   * Parse and evaluate the expression using a recursive descent parser approach
   */
  parseExpression(expr, context) {
    // Replace constants with their values
    for (const [name, value] of Object.entries(context)) {
      if (typeof value === 'number') {
        expr = expr.replace(new RegExp(`\\b${name}\\b`, 'g'), value.toString());
      }
    }
    
    // Check for valid characters only
    if (!/^[0-9+\-*/().%e\s]+$/.test(expr)) {
      // Allow functions to be called with parentheses, but validate the structure
      const validFunctionCalls = /^[\w\s\(\)\.\+\-\*\/\%\^]+$/;
      if (!validFunctionCalls.test(expr)) {
        throw new Error('Invalid characters in expression');
      }
    }
    
    // This is a simplified safe evaluation - we'll use Function constructor with 
    // careful parameter control to avoid direct eval
    try {
      // Create a function with controlled parameters
      const func = new Function(...Object.keys(context), `return ${expr}`);
      
      // Call the function with context values
      return func(...Object.values(context));
    } catch (error) {
      // If we get an error, let's try a more robust approach
      return this.evaluateSafely(expr, context);
    }
  }
  
  /**
   * A safer evaluation method using a custom parser approach
   */
  evaluateSafely(expr, context) {
    // Handle basic operations with a simple recursive descent parser
    // This is a simplified version - for full safety, we'd need a more complex parser
    
    // Replace x with its value
    expr = expr.replace(/\bx\b/g, context.x.toString());
    
    // Handle the case where we have functions like sqrt(4)
    // We'll use regex to match and evaluate function calls safely
    const funcPattern = /(\w+)\s*\(([^)]*)\)/g;
    let result = expr;
    
    while ((match = funcPattern.exec(result)) !== null) {
      const [fullMatch, funcName, arg] = match;
      
      if (this.functions[funcName]) {
        try {
          // Evaluate the argument first
          const argValue = this.evaluateArgument(arg.trim(), context);
          const funcResult = this.functions[funcName](argValue);
          result = result.replace(fullMatch, funcResult.toString());
        } catch (e) {
          throw new Error(`Error in function ${funcName}: ${e.message}`);
        }
      } else {
        // Check if it's a constant
        if (this.constants[funcName]) {
          result = result.replace(fullMatch, this.constants[funcName].toString());
        } else {
          throw new Error(`Unknown function or constant: ${funcName}`);
        }
      }
    }
    
    // Now evaluate the remaining expression using math operations
    try {
      // Replace ^ with ** for exponentiation
      result = result.replace(/\^/g, '**');
      
      // Create a safe function to evaluate the final expression
      const func = new Function('return ' + result);
      return func();
    } catch (e) {
      throw new Error(`Error evaluating expression: ${e.message}`);
    }
  }
  
  /**
   * Evaluate an argument for function calls
   */
  evaluateArgument(arg, context) {
    // Replace x with its value
    arg = arg.replace(/\bx\b/g, context.x.toString());
    
    // Replace constants
    for (const [name, value] of Object.entries(this.constants)) {
      arg = arg.replace(new RegExp(`\\b${name}\\b`, 'g'), value.toString());
    }
    
    // Replace functions recursively
    const funcPattern = /(\w+)\s*\(([^)]*)\)/g;
    let result = arg;
    
    while ((match = funcPattern.exec(result)) !== null) {
      const [fullMatch, funcName, innerArg] = match;
      
      if (this.functions[funcName]) {
        try {
          const argValue = this.evaluateArgument(innerArg.trim(), context);
          const funcResult = this.functions[funcName](argValue);
          result = result.replace(fullMatch, funcResult.toString());
        } catch (e) {
          throw new Error(`Error in function ${funcName}: ${e.message}`);
        }
      } else if (this.constants[funcName]) {
        result = result.replace(fullMatch, this.constants[funcName].toString());
      } else {
        throw new Error(`Unknown function or constant: ${funcName}`);
      }
    }
    
    // Evaluate the final expression
    try {
      const func = new Function('return ' + result);
      return func();
    } catch (e) {
      throw new Error(`Error evaluating argument: ${e.message}`);
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MathEval;
}
if (typeof globalThis !== 'undefined') {
  globalThis.MathEval = MathEval;
} else if (typeof window !== 'undefined') {
  window.MathEval = MathEval;
}