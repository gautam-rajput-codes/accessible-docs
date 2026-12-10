# Patterns and Matching

> **In this page:**
> - What patterns are and what they are made of (literals, variables, wildcards, and more).
> - How Rust uses patterns to check data shapes and control program flow.
> - An overview of what this chapter covers, including valid pattern locations, refutability, and syntax options.

Patterns are a special syntax in Rust. They let you match the structure of simple and complex data types. 

By using patterns with `match` expressions and other tools, you get tight control over your program's flow. 

A pattern can combine:
- Literals
- Destructured arrays, enums, structs, or tuples
- Variables
- Wildcards
- Placeholders

Examples of patterns include `x`, `(a, 3)`, and `Some(Color::Red)`. These components describe the shape of data. 

Your program checks data values against these patterns. This check tells the program if the data has the correct shape to run a specific piece of code.

To use a pattern, you compare it to a value. If the pattern matches the value, you can use parts of that value in your code. 

Think back to the `match` expressions in Chapter 6, like the coin-sorting machine. If the value fits the pattern's shape, you use the named pieces. If it does not fit, the code for that pattern does not run.

This chapter serves as a reference for patterns. We will cover:
- Where you can use patterns.
- The difference between refutable and irrefutable patterns.
- The various kinds of pattern syntax available.

By the end of this chapter, you will know how to use patterns to express many concepts clearly.
