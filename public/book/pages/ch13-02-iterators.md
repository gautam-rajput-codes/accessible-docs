# Processing a Series of Items with Iterators

> **In this page:**
> - Learn how Rust iterators process a sequence of items step by step.
> - Understand the `Iterator` trait and the `next` method.
> - Explore consuming adapters and iterator adapters like `map` and `filter`.

The iterator pattern lets you perform tasks on a sequence of items one by one. An iterator handles the logic of going through each item and knowing when the sequence ends. Using iterators means you do not have to write this loop logic yourself.

In Rust, iterators are **lazy**. This means they do nothing until you call a method that consumes the iterator and uses it up. 

For example, Listing 13-10 creates an iterator over items in a vector named `v1` by calling the `iter` method. By itself, this code does nothing useful.

**Listing 13-10 (src/main.rs):** *Creating an iterator*
```rust
    let v1 = vec![1, 2, 3];

    let v1_iter = v1.iter();
```

The iterator lives in the `v1_iter` variable. Once created, you can use it in different ways. 

Earlier in Chapter 3 (Listing 3-5), you used a `for` loop to go through an array's items. Under the hood, a `for` loop creates and consumes an iterator automatically.

In Listing 13-11, we separate creating the iterator from using it in a `for` loop. The loop calls the iterator, and each element prints out in turn.

**Listing 13-11 (src/main.rs):** *Using an iterator in a `for` loop*
```rust
    let v1 = vec![1, 2, 3];

    let v1_iter = v1.iter();

    for val in v1_iter {
        println!("Got: {val}");
    }
```

In languages without standard iterators, you might loop using an index variable (starting at 0) and increment it until you reach the vector's length. 

Rust iterators handle all of that logic for you. This reduces repetitive code and works with many data types, not just vectors you can index. Let's see how they work.

## The `Iterator` Trait and the `next` Method

All iterators implement the `Iterator` trait from the standard library. Here is its definition:

```rust
pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;

    // methods with default implementations elided
}
```

This definition uses an **associated type**: `type Item` and `Self::Item`. We will cover associated types in detail in Chapter 20. 

For now, remember this: implementing `Iterator` requires defining an `Item` type, which matches the type returned by the iterator's `next` method.

The `Iterator` trait requires only one method: `next`. It returns one item at a time wrapped in `Some`, and returns `None` when iteration finishes.

We can call `next` directly on iterators. Listing 13-12 shows what repeated calls to `next` return.

*Note: This example does not compile on its own as a playground snippet without proper test harness setup, but it shows the conceptual output.*

**Listing 13-12 (src/lib.rs):** *Calling the `next` method on an iterator*
```rust
    #[test]
    fn iterator_demonstration() {
        let v1 = vec![1, 2, 3];

        let mut v1_iter = v1.iter();

        assert_eq!(v1_iter.next(), Some(&1));
        assert_eq!(v1_iter.next(), Some(&2));
        assert_eq!(v1_iter.next(), Some(&3));
        assert_eq!(v1_iter.next(), None);
    }
```

Notice that `v1_iter` must be **mutable**. Calling `next` changes the internal state of the iterator so it remembers its position. 

Each call to `next` consumes an item. We did not need to make `v1_iter` mutable in a `for` loop because the loop takes ownership of the iterator and makes it mutable behind the scenes.

Also note that `next` returns immutable references (`&1`, `&2`, `&3`) because `iter` produces references. 
- To take ownership of `v1` and return owned values, call `into_iter`.
- To iterate over mutable references, call `iter_mut`.

## Methods That Consume the Iterator

The `Iterator` trait includes many default methods provided by the standard library. Some methods call `next` inside their definition, which is why implementing `next` is required.

Methods that call `next` are called **consuming adapters**. Calling them uses up the iterator. 

An example is the `sum` method. It takes ownership of the iterator, calls `next` repeatedly to add up all the items, and returns the total. Listing 13-13 shows a test for `sum`.

**Listing 13-13 (src/lib.rs):** *Calling the `sum` method to get the total of all items in the iterator*
```rust
    #[test]
    fn iterator_sum() {
        let v1 = vec![1, 2, 3];

        let v1_iter = v1.iter();

        let total: i32 = v1_iter.sum();

        assert_eq!(total, 6);
    }
```

You cannot use `v1_iter` after calling `sum` because `sum` takes ownership of the iterator.

## Methods That Produce Other Iterators

**Iterator adapters** are methods on the `Iterator` trait that do not consume the iterator. Instead, they change some aspect of the original iterator to produce a new one.

Listing 13-14 uses the `map` method. It takes a closure and calls it on each item as it iterates. 

The `map` method returns a new iterator with modified items. In this example, the closure adds 1 to each item.

**Listing 13-14 (src/main.rs):** *Calling the iterator adapter `map` to create a new iterator*
```rust
    let v1: Vec<i32> = vec![1, 2, 3];

    v1.iter().map(|x| x + 1);
```

*Note: This code produces a warning because the new iterator is never consumed.*

When you run this, Cargo gives a warning:

```console
$ cargo run
   Compiling iterators v0.1.0 (file:///projects/iterators)
warning: unused `Map` that must be used
 --> src/main.rs:4:5
  |
4 |     v1.iter().map(|x| x + 1);
  |     ^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = note: iterators are lazy and do nothing unless consumed
  = note: `#[warn(unused_must_use)]` (part of `#[warn(unused)]`) on by default
help: use `let _ = ...` to ignore the resulting value
  |
4 |     let _ = v1.iter().map(|x| x + 1);
  |     +++++++

warning: `iterators` (bin "iterators") generated 1 warning
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.47s
```

The code in Listing 13-14 does nothing because the closure is never called. Iterator adapters are lazy, so we must consume the iterator.

To fix this and consume the iterator, we use the `collect` method. `collect` consumes the iterator and puts the results into a collection data type like a vector.

In Listing 13-15, we collect the mapped results into a new vector.

**Listing 13-15 (src/main.rs):** *Calling the `map` method to create a new iterator, and then calling the `collect` method to consume the new iterator and create a vector*
```rust
    let v1: Vec<i32> = vec![1, 2, 3];

    let v2: Vec<_> = v1.iter().map(|x| x + 1).collect();

    assert_eq!(v2, vec![2, 3, 4]);
```

Because `map` takes a closure, you can run any operation you want on each item. This lets you customize behavior while reusing Rust's built-in iteration logic.

You can chain multiple iterator adapters together to perform complex tasks cleanly. However, because iterators are lazy, you must call a consuming adapter at the end to get results.

<!-- Old headings. Do not remove or links may break. -->

<a id="using-closures-that-capture-their-environment"></a>

## Closures That Capture Their Environment

Many iterator adapters take closures as arguments. Often, these closures capture variables from their environment.

For example, the `filter` method takes a closure that returns a `bool` for each item:
- If the closure returns `true`, the item is kept in the new iterator.
- If the closure returns `false`, the item is filtered out.

In Listing 13-16, we use `filter` with a closure that captures the `shoe_size` variable from its environment. It iterates over a collection of `Shoe` structs and returns only shoes of that size.

**Listing 13-16 (src/lib.rs):** *Using the `filter` method with a closure that captures `shoe_size`*
```rust
#[derive(PartialEq, Debug)]
struct Shoe {
    size: u32,
    style: String,
}

fn shoes_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<Shoe> {
    shoes.into_iter().filter(|s| s.size == shoe_size).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filters_by_size() {
        let shoes = vec![
            Shoe {
                size: 10,
                style: String::from("sneaker"),
            },
            Shoe {
                size: 13,
                style: String::from("sandal"),
            },
            Shoe {
                size: 10,
                style: String::from("boot"),
            },
        ];

        let in_my_size = shoes_in_size(shoes, 10);

        assert_eq!(
            in_my_size,
            vec![
                Shoe {
                    size: 10,
                    style: String::from("sneaker")
                },
                Shoe {
                    size: 10,
                    style: String::from("boot")
                },
            ]
        );
    }
}
```

The `shoes_in_size` function takes ownership of a vector of shoes and a target shoe size. 

Inside the function:
1. `into_iter()` creates an iterator that takes ownership of the vector.
2. `filter()` adapts that iterator, keeping only elements where the closure returns `true`.
3. The closure captures `shoe_size` from the environment and compares it with each shoe's size.
4. `collect()` gathers the matching shoes into a new vector and returns it.

The test confirms that calling `shoes_in_size` returns only the shoes matching the specified size.
