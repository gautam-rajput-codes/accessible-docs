# Generic Types, Traits, and Lifetimes

> **In this page:**
> - Learn how programming languages and Rust use *generics* as abstract stand-ins for types.
> - Review how to remove duplicate code by extracting functions.
> - Preview what you will learn about generics, traits, and lifetimes in this chapter.

Every programming language needs tools to handle duplicated concepts. In Rust, one such tool is **generics**. Generics are abstract stand-ins for concrete types or other properties. We can describe the behavior of generics without knowing what types will replace them when compiling and running the code.

Functions can take parameters of a generic type instead of a concrete type like `i32` or `String`. We have already used generics in previous chapters:
- Chapter 6: `Option<T>`
- Chapter 8: `Vec<T>` and `HashMap<K, V>`
- Chapter 9: `Result<T, E>`

In this chapter, you will learn how to define your own generic types, functions, and methods!

## What You Will Learn in This Chapter

1. **Extracting functions:** We will review how to remove code duplication by extracting a function.
2. **Generic functions, structs, and enums:** We will use the same extraction technique to build generic functions, and use generics in structs and enums.
3. **Traits:** You will learn how to define shared behavior in a generic way and constrain generic types.
4. **Lifetimes:** We will explore lifetimes, which are a special kind of generic that help the compiler understand how references relate to each other.

---

## Removing Duplication by Extracting a Function

Generics let us replace specific types with placeholders to remove code duplication. Before we look at generics syntax, let's look at how to remove duplication using a normal function. This helps us recognize patterns where generics will also be useful.

We start with a short program in **Listing 10-1** that finds the largest number in a list.

**Listing 10-1 (src/main.rs):** *Finding the largest number in a list of numbers*
```rust
fn main() {
    let number_list = vec![34, 50, 25, 100, 65];

    let mut largest = &number_list[0];

    for number in &number_list {
        if number > largest {
            largest = number;
        }
    }

    println!("The largest number is {largest}");
}
```

### How Listing 10-1 Works

1. We store a list of integers in `number_list`.
2. We store a reference to the first number in a variable named `largest`.
3. We loop through all the numbers in the list.
4. If a number is greater than `largest`, we update `largest` to point to that number.
5. After checking all numbers, `largest` points to 100.

---

## Finding the Largest Number in Two Lists

Suppose we need to find the largest number in *two* different lists. One way is to duplicate the code, as shown in **Listing 10-2**.

**Listing 10-2 (src/main.rs):** *Code to find the largest number in *two* lists of numbers*
```rust
fn main() {
    let number_list = vec![34, 50, 25, 100, 65];

    let mut largest = &number_list[0];

    for number in &number_list {
        if number > largest {
            largest = number;
        }
    }

    println!("The largest number is {largest}");

    let number_list = vec![102, 34, 6000, 89, 54, 2, 43, 8];

    let mut largest = &number_list[0];

    for number in &number_list {
        if number > largest {
            largest = number;
        }
    }

    println!("The largest number is {largest}");
}
```

While this code works, duplicating code is tedious and error-prone. If we want to change the logic later, we have to update it in multiple places.

---

## Eliminating Duplication with a Function

To remove this duplication, we can extract the logic into a reusable function that accepts any list of integers.

In **Listing 10-3**, we create a function named `largest` and call it for both lists.

**Listing 10-3 (src/main.rs):** *Abstracted code to find the largest number in two lists*
```rust
fn largest(list: &[i32]) -> &i32 {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];

    let result = largest(&number_list);
    println!("The largest number is {result}");

    let number_list = vec![102, 34, 6000, 89, 54, 2, 43, 8];

    let result = largest(&number_list);
    println!("The largest number is {result}");
}
```

The `largest` function takes a parameter named `list`. This parameter represents any slice of `i32` values. 

### Summary of Extraction Steps

To change duplicated code into a function (moving from Listing 10-2 to Listing 10-3), we followed these steps:

1. Identify the duplicate code.
2. Move the duplicate code into a function body, defining its inputs and return values in the function signature.
3. Replace the duplicated code blocks with calls to the new function.

Next, we will use these exact steps with generics to reduce code duplication when working with different types. 

For example, what if we had one function for `i32` slices and another function for `char` slices? How can we eliminate that duplication? Let's find out!
