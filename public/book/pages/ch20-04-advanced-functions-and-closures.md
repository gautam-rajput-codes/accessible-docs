# Advanced Functions and Closures

> **In this page:**
> - Learn how to use function pointers (`fn`) to pass regular functions around just like closures.
> - Understand how to return closures from functions using `impl Trait` and trait objects (`Box<dyn Fn>`).

This section explores advanced features related to functions and closures, including function pointers and returning closures.

## Function Pointers

We’ve talked about how to pass closures to functions. You can also pass regular functions to functions! 

This technique is useful when you want to pass a function you’ve already defined rather than creating a new closure. 

Functions coerce to the type `fn` (with a lowercase _f_). Do not confuse this with the `Fn` closure trait. 
The `fn` type is called a **function pointer**. Passing functions with function pointers allows you to use functions as arguments to other functions.

### Function Pointer Syntax

The syntax for specifying that a parameter is a function pointer is similar to that of closures. 

In Listing 20-28, we define a function `add_one` that adds 1 to its parameter. 
The function `do_twice` takes two parameters:
1. A function pointer to any function that takes an `i32` parameter and returns an `i32`.
2. One `i32` value.

The `do_twice` function calls the function `f` twice, passes the `arg` value to it each time, and then adds the two results together. 
The `main` function calls `do_twice` with the arguments `add_one` and `5`.

**Listing 20-28 (src/main.rs):** *Using the `fn` type to accept a function pointer as an argument*
```rust
fn add_one(x: i32) -> i32 {
    x + 1
}

fn do_twice(f: fn(i32) -> i32, arg: i32) -> i32 {
    f(arg) + f(arg)
}

fn main() {
    let answer = do_twice(add_one, 5);

    println!("The answer is: {answer}");
}
```

This code prints `The answer is: 12`. 
We specify that the parameter `f` in `do_twice` is an `fn` that takes one parameter of type `i32` and returns an `i32`. 
We can then call `f` in the body of `do_twice`. 
In `main`, we pass the function name `add_one` as the first argument to `do_twice`.

### `fn` Type vs Closure Traits

Unlike closures, `fn` is a concrete type rather than a trait. 
Therefore, we specify `fn` as the parameter type directly. We do not need to declare a generic type parameter with one of the `Fn` traits as a trait bound.

Function pointers implement all three closure traits (`Fn`, `FnMut`, and `FnOnce`). 
This means you can always pass a function pointer as an argument to a function that expects a closure. 

Usually, it is best to write your functions using a generic type and one of the closure traits so your functions can accept **either** functions or closures.

However, there are times when you want to accept *only* `fn` and not closures. 
For example, when interfacing with external code written in C that doesn't have closures (C functions can accept function pointers as arguments, but C does not have closures).

### Using Functions Where Closures Are Expected

Let's look at an example where you can use either an inline closure or a named function with the `map` method from the standard library's `Iterator` trait. 

To use `map` to turn a vector of numbers into a vector of strings, we could use a closure, as shown in Listing 20-29.

**Listing 20-29:** *Using a closure with the `map` method to convert numbers to strings*
```rust
    let list_of_numbers = vec![1, 2, 3];
    let list_of_strings: Vec<String> =
        list_of_numbers.iter().map(|i| i.to_string()).collect();
```

Alternatively, we can name a function as the argument to `map` instead of using a closure. 
Listing 20-30 shows what this looks like.

**Listing 20-30:** *Using the `String::to_string` function with the `map` method to convert numbers to strings*
```rust
    let list_of_numbers = vec![1, 2, 3];
    let list_of_strings: Vec<String> =
        list_of_numbers.iter().map(ToString::to_string).collect();
```

*Note:* We must use fully qualified syntax here because there are multiple functions available named `to_string`. 
Here, we are using the `to_string` function defined in the `ToString` trait, which the standard library implements for any type that implements `Display`.

### Using Enum Initializers as Function Pointers

Remember that the name of each enum variant we define also becomes an initializer function. 
We can use these initializer functions as function pointers that implement the closure traits. 
This means we can pass enum initializer functions as arguments for methods that take closures, as seen in Listing 20-31.

**Listing 20-31:** *Using an enum initializer with the `map` method to create a `Status` instance from numbers*
```rust
    enum Status {
        Value(u32),
        Stop,
    }

    let list_of_statuses: Vec<Status> = (0u32..20).map(Status::Value).collect();
```

Here, we create `Status::Value` instances using each `u32` value in the range by passing the initializer function `Status::Value` to `map`. 
Some programmers prefer this style, while others prefer closures. They compile to the exact same code, so use whichever style is clearer to you.

## Returning Closures

Closures are represented by traits. This means you **cannot** return closures directly from functions. 

In most cases where you want to return a trait, you can use the concrete type that implements the trait as the return value. 
However, you cannot do that with closures because they do not have a concrete type that you can write out. 
For example, you are not allowed to use the function pointer `fn` as a return type if the closure captures any values from its environment.

Instead, you can use the `impl Trait` syntax. You can return any function type using `Fn`, `FnOnce`, or `FnMut`. 
For example, the code in Listing 20-32 compiles successfully.

**Listing 20-32:** *Returning a closure from a function using the `impl Trait` syntax*
```rust
fn returns_closure() -> impl Fn(i32) -> i32 {
    |x| x + 1
}
```

### Returning Multiple Closures with Different Types

Each closure has its own unique, hidden type. 
If you need to return multiple functions that have the same signature but different implementations, you cannot just use `impl Fn` directly in a collection (like a vector). 

Consider what happens if you write the code in Listing 20-33.

**Listing 20-33 (src/main.rs):** *Creating a `Vec<T>` of closures defined by functions that return `impl Fn` types*
```rust
fn main() {
    let handlers = vec![returns_closure(), returns_initialized_closure(123)];
    for handler in handlers {
        let output = handler(5);
        println!("{output}");
    }
}

fn returns_closure() -> impl Fn(i32) -> i32 {
    |x| x + 1
}

fn returns_initialized_closure(init: i32) -> impl Fn(i32) -> i32 {
    move |x| x + init
}
```
*Note: This example does not compile yet.*

If we try to compile this, Rust gives us an error:

```text
$ cargo build
   Compiling functions-example v0.1.0 (file:///projects/functions-example)
error[E0308]: mismatched types
  --> src/main.rs:2:44
   |
 2 |     let handlers = vec![returns_closure(), returns_initialized_closure(123)];
   |                                            ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ expected opaque type, found a different opaque type
...
 9 | fn returns_closure() -> impl Fn(i32) -> i32 {
   |                         ------------------- the expected opaque type
...
13 | fn returns_initialized_closure(init: i32) -> impl Fn(i32) -> i32 {
   |                                              ------------------- the found opaque type
   |
   = note: expected opaque type `impl Fn(i32) -> i32`
              found opaque type `impl Fn(i32) -> i32`
   = note: distinct uses of `impl Trait` result in different opaque types
```

The error message explains that whenever we return an `impl Trait`, Rust creates a unique **opaque type**. 
Even though both functions return closures implementing the trait `Fn(i32) -> i32`, the opaque types Rust generates for each are distinct and different from one another.

To fix this, we can use a **trait object** by putting the closure inside a `Box`, as shown in Listing 20-34.

**Listing 20-34:** *Creating a `Vec<T>` of closures defined by functions that return `Box<dyn Fn>` so that they have the same type*
```rust
fn returns_closure() -> Box<dyn Fn(i32) -> i32> {
    Box::new(|x| x + 1)
}

fn returns_initialized_closure(init: i32) -> Box<dyn Fn(i32) -> i32> {
    Box::new(move |x| x + init)
}
```

This code compiles successfully! 

Next, let’s look at macros!
