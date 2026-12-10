# To `panic!` or Not to `panic!`

> **In this page:**
> - When to use `panic!` versus returning `Result` in your Rust code.
> - Why examples, prototypes, and tests often use `panic!` methods like `unwrap`.
> - How to use custom types, like `Guess`, to validate input and make your code safer.

How do you decide when to call `panic!` and when to return a `Result`? 

When code panics, the program stops immediately. There is no way to recover. You could call `panic!` for any error, whether the program can recover or not. However, if you do that, you take away the caller's choice. 

When you return a `Result`, you give the calling code options:
- The caller can try to recover from the error in a way that makes sense for them.
- Or, the caller can decide the error cannot be fixed, and they can call `panic!` themselves.

Because of this, returning `Result` is the best default choice when writing a function that might fail.

In some situations—like writing examples, prototype code, and tests—it is better to write code that panics instead of returning `Result`. Let's explore why. Then, we will look at situations where the compiler thinks something can fail, but you know as a human that it cannot. Finally, we will cover general guidelines for when to panic in library code.

## Examples, Prototype Code, and Tests

When writing an example to explain a concept, adding heavy error-handling code makes the example confusing. Readers understand that calling `unwrap` in an example is just a placeholder. In real applications, you would handle the error based on your own needs.

Similarly, the `unwrap` and `expect` methods are very useful when you are prototyping. When you are still building the basic shape of a program, you might not know how you want to handle errors yet. `unwrap` and `expect` leave clear markers in your code so you can easily find them later and make your program robust.

If a method call fails inside a test, you want the whole test to fail. This is true even if that method is not the main feature being tested. Because `panic!` marks a test as failed, calling `unwrap` or `expect` in tests is exactly what you should do.

<!-- Old headings. Do not remove or links may break. -->

<a id="cases-in-which-you-have-more-information-than-the-compiler"></a>

## When You Have More Information Than the Compiler

Sometimes, you have extra logic that ensures a `Result` will always be an `Ok` value, but the compiler cannot understand that logic. 

Even if you know an error is impossible, the function you call still returns a `Result`. If you inspect the code manually and know for certain you will never get an `Err`, it is completely fine to call `expect`. Be sure to explain why in the error message text.

Here is an example:

**Listing (src/main.rs):**
```rust
    use std::net::IpAddr;

    let home: IpAddr = "127.0.0.1"
        .parse()
        .expect("Hardcoded IP address should be valid");
```

In this code, we create an `IpAddr` by parsing a hardcoded string. We can clearly see that `"127.0.0.1"` is a valid IP address. 

However, passing a hardcoded string does not change the return type of `parse`. We still get a `Result` value. The compiler forces us to handle the `Result` because it is not smart enough to prove that `"127.0.0.1"` is always valid. 

If the IP address came from a user instead—where it could actually be invalid—we would definitely handle the `Result` properly. By writing a clear note in `expect`, we remind ourselves to change the code later if the IP address source ever changes.

## Guidelines for Error Handling

It is a good idea to make your code panic when it enters a **bad state**. 

In Rust, a bad state means an assumption, guarantee, contract, or invariant has been broken. For example, someone passed invalid, contradictory, or missing values to your code. 

A bad state usually has these features:
- It is completely unexpected, unlike normal errors like a user typing the wrong file format.
- Your code from that point on relies on *not* being in that bad state, instead of checking for problems at every single step.
- There is no easy way to encode this rule into Rust's types. (We will look at an example of encoding states as types in Chapter 18).

### When to Return an Error vs When to Panic

If someone calls your library and passes invalid values, you should return an error if possible. That way, the user can decide what to do.

However, if continuing would be insecure or harmful, calling `panic!` is the best choice. This alerts the developer to a bug in their code so they can fix it during development. 

Similarly, `panic!` is appropriate when you call external code that you cannot control, and it returns an invalid state that you cannot fix.

When failure is expected, return a `Result` instead of calling `panic!`. Examples include:
- A parser receiving malformed data.
- An HTTP request hitting a rate limit.

Returning `Result` tells the caller that failure is a normal possibility they must handle.

### Security and Function Contracts

When your code performs an operation that could put a user at risk if called with bad values, your code must verify the values first and panic if they are invalid. This is vital for security: operating on invalid data can open your program up to vulnerabilities.

This is why the standard library panics if you try to access memory out of bounds. Accessing memory that does not belong to you is a major security flaw.

Functions often have **contracts**. A contract means: "This function only guarantees correct behavior if your inputs meet specific rules." 

Panicking when a contract is violated makes total sense because:
- A contract violation is always a bug in the calling code.
- It is not an error the caller should have to handle at runtime.
- The calling programmers need to fix their code.

You should always explain a function's contracts in its API documentation, especially when a violation will cause a panic.

### Let the Type System Do the Work

Writing error checks in every single function is tedious and verbose. Fortunately, you can use Rust's type system and the compiler to do the checks for you.

If your function takes a specific type as a parameter, you can write your logic knowing the compiler already guaranteed the value is valid. 

For example:
- If you use a type instead of an `Option`, your program expects to have *something* rather than *nothing*. Your code only needs to handle the `Some` case, not `None`. Code that tries to pass nothing will fail to compile.
- If you use an unsigned integer like `u32`, the compiler ensures the number can never be negative.

<!-- Old headings. Do not remove or links may break. -->

<a id="creating-custom-types-for-validation"></a>

## Custom Types for Validation

Let's take the idea of using Rust's type system even further by creating custom types for validation.

Think back to the guessing game in Chapter 2, where our program asked the user for a number between 1 and 100. Back then, we never validated that the guess was actually between 1 and 100 before checking it against the secret number. We only checked that it was positive. 

In that simple game, the consequences were minor. Our "Too high" or "Too low" messages still worked. But validating the range properly makes the game much better.

One way to do this is to parse the guess as an `i32` (allowing negative numbers), and then check the range with an `if` statement like this:

**Listing (src/main.rs):** *Note: This example does not compile yet.*
```rust
    loop {
        // --snip--

        let guess: i32 = match guess.trim().parse() {
            Ok(num) => num,
            Err(_) => continue,
        };

        if guess < 1 || guess > 100 {
            println!("The secret number will be between 1 and 100.");
            continue;
        }

        match guess.cmp(&secret_number) {
            // --snip--
    }
```

The `if` expression checks if the value is out of range, warns the user, and calls `continue` to ask for a new guess. Once past the `if` check, we know for sure that `guess` is between 1 and 100.

However, this solution has a drawback. If your program has many functions that require a number between 1 and 100, writing this check everywhere is tedious and can hurt performance.

Instead, we can create a new type in a dedicated module and put our validation inside it. Then, other functions can safely use this new type in their signatures without repeating checks.

**Listing 9-13 (src/guessing_game.rs):** *A `Guess` type that will only continue with values between 1 and 100*
```rust
pub struct Guess {
    value: i32,
}

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 || value > 100 {
            panic!("Guess value must be between 1 and 100, got {value}.");
        }

        Guess { value }
    }

    pub fn value(&self) -> i32 {
        self.value
    }
}
```

### How the `Guess` Type Works

Note that this code in *src/guessing_game.rs* requires adding `mod guessing_game;` in *src/lib.rs*.

1. **The Struct:** Inside the module, we define a struct named `Guess` with a private field named `value` of type `i32`.
2. **The `new` Function:** We implement an associated function named `new` that takes an `i32` and returns a `Guess`. 
   - If the value is less than 1 or greater than 100, it calls `panic!`. This alerts the programmer to a bug in their code.
   - If the value is valid, it returns a new `Guess` instance.
3. **The Getter Method:** We implement a method named `value` that borrows `self` and returns the inner `i32`. 
   - Because the `value` field is private, outside code cannot change it directly. 
   - Outside code *must* use `Guess::new`, which guarantees that every `Guess` has already been checked.

Any function that needs a number between 1 and 100 can now accept or return a `Guess` instead of an `i32`. This makes the function signature crystal clear and eliminates duplicate validation checks.

## Summary

Rust's error-handling features help you write robust, reliable code:
- The `panic!` macro tells the program it is in an unrecoverable state and stops execution immediately.
- The `Result` enum uses Rust's type system to represent recoverable errors, forcing calling code to handle success and failure properly.

Using `panic!` and `Result` in the right situations makes your programs resilient against unexpected problems.

Now that you have seen how the standard library uses generics with `Option` and `Result`, we will explore how generics work in detail and how you can use them in your own code.

[encoding]: ch18-03-oo-design-patterns.html#encoding-states-and-behavior-as-types
