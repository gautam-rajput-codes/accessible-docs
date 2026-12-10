# Error Handling

> **In this page:**
> - Why Rust requires you to handle potential errors before your code compiles.
> - The difference between recoverable errors and unrecoverable errors.
> - How Rust uses `panic!` and `Result<T, E>` instead of exceptions.

Errors happen in all software programs. Rust gives you powerful tools to handle when things go wrong. 

In many cases, Rust forces you to acknowledge that an error might happen. You must handle it before your code will compile. This keeps your programs safe and reliable before you release them.

## Two Types of Errors

Rust divides errors into two main groups:

1. **Recoverable errors**: These are normal problems, like a *file not found* error. For these, you usually want to tell the user what happened and try again.
2. **Unrecoverable errors**: These are always bugs, like trying to read past the end of a list (array). For these, you want to stop the program immediately.

## How Rust Handles Errors

Many programming languages use exceptions to handle both types of errors in the same way. Rust does **not** use exceptions. 

Instead, Rust uses two different tools:
- **`Result<T, E>`**: Used for recoverable errors.
- **`panic!` macro**: Stops the program when an unrecoverable error happens.

In this chapter, you will learn about:
- Calling `panic!` to stop a program.
- Returning `Result<T, E>` values.
- How to choose between recovering from an error or stopping execution.
