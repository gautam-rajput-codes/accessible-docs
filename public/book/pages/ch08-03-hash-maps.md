# Storing Keys with Associated Values in Hash Maps

> **In this page:**
> - Learn how to create and use `HashMap<K, V>` to store key-value pairs.
> - Understand ownership rules and how to update values using `entry` and `or_insert`.
> - Explore how hashing functions work and practice with collection exercises.

The last common collection is the **hash map**. The type `HashMap<K, V>` stores associations between keys of type `K` and values of type `V`. It uses a **hashing function** to decide where to store these keys and values in memory.

Other programming languages call this data structure by different names, such as:
- Hash
- Map
- Object
- Hash table
- Dictionary
- Associative array

## Why Use Hash Maps?

Vectors let you look up items by using an index number. Hash maps let you look up data using any type of key you choose. 

For example, in a game, you can store each team's score in a hash map where:
- The **key** is the team's name (a `String`).
- The **value** is the team's score (an integer).

Given a team's name, you can quickly find its score. In this section, we will learn the basic hash map API. The standard library provides many more helpful functions for `HashMap<K, V>` as well.

## Creating a New Hash Map

You can create an empty hash map with `HashMap::new` and add elements using the `insert` method. 

**Listing 8-20:** *Creating a new hash map and inserting some keys and values*
```rust
    use std::collections::HashMap;

    let mut scores = HashMap::new();

    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Yellow"), 50);
```

### Important Details About Hash Maps:
- **Importing:** You must bring `HashMap` into scope with `use std::collections::HashMap;`. It is not included automatically in the prelude because it is used less often than vectors or strings.
- **No Macro:** There is no built-in macro to create hash maps directly.
- **Heap Storage:** Like vectors, hash maps store their data on the heap.
- **Homogeneous Types:** All keys in a hash map must share the exact same type, and all values must share the exact same type. In Listing 8-20, the keys are `String` and the values are `i32`.

## Accessing Values in a Hash Map

You can look up a value by passing its key to the `get` method.

**Listing 8-21:** *Accessing the score for the Blue team stored in the hash map*
```rust
    use std::collections::HashMap;

    let mut scores = HashMap::new();

    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Yellow"), 50);

    let team_name = String::from("Blue");
    let score = scores.get(&team_name).copied().unwrap_or(0);
```

### How `get` Works:
- The `get` method returns an `Option<&V>` (a reference to the value).
- If the key is not found, `get` returns `None`.
- `.copied()` converts `Option<&i32>` into `Option<i32>`.
- `.unwrap_or(0)` sets `score` to `0` if the key is missing from the hash map.

### Iterating Over Hash Maps:
You can loop through every key-value pair in a hash map using a `for` loop, just like with vectors:

```rust
    use std::collections::HashMap;

    let mut scores = HashMap::new();

    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Yellow"), 50);

    for (key, value) in &scores {
        println!("{key}: {value}");
    }
```

This code prints each pair in an **arbitrary order** (not necessarily insertion order):

```text
Yellow: 50
Blue: 10
```

## Managing Ownership in Hash Maps

How ownership works depends on the data type:
- **Copy Types:** For types that implement the `Copy` trait (like `i32`), values are copied into the hash map.
- **Owned Types:** For owned values (like `String`), the values are moved into the hash map, and the hash map becomes their owner.

**Listing 8-22:** *Showing that keys and values are owned by the hash map once they’re inserted*
```rust
    use std::collections::HashMap;

    let field_name = String::from("Favorite color");
    let field_value = String::from("Blue");

    let mut map = HashMap::new();
    map.insert(field_name, field_value);
    // field_name and field_value are invalid at this point, try using them and
    // see what compiler error you get!
```
*Note: This example does not compile yet.*

You cannot use `field_name` or `field_value` after calling `insert`, because their ownership moved into the map.

If you insert references instead of owned values, the values are not moved. However, any data pointed to by references must stay valid for as long as the hash map exists. Chapter 10 covers this in detail under [Validating References with Lifetimes](ch10-03-lifetime-syntax.html#validating-references-with-lifetimes).

## Updating a Hash Map

Although hash maps can grow, **each unique key can only have one value at a time**. (Multiple keys can share the same value, such as both Blue and Yellow having a score of `10`).

When updating data, you must decide how to handle existing keys:
1. **Overwrite** the old value with a new one.
2. **Keep** the old value and ignore the new one if the key already exists.
3. **Combine** the old and new values together.

### Overwriting a Value

If you insert a key and then insert the same key again with a new value, the old value is replaced.

**Listing 8-23:** *Replacing a value stored with a particular key*
```rust
    use std::collections::HashMap;

    let mut scores = HashMap::new();

    scores.insert(String::from("Blue"), 10);
    scores.insert(String::from("Blue"), 25);

    println!("{scores:?}");
```

This code prints `{"Blue": 25}` because the original `10` was overwritten by `25`.

### Adding a Key and Value Only If a Key Isn’t Present

Often, you want to check if a key exists:
- If it exists, keep the current value.
- If it does not exist, insert the key and a new value.

Hash maps provide a special method called `entry` for this exact task. The `entry` method returns an `Entry` enum representing a key that may or may not exist.

**Listing 8-24:** *Using the `entry` method to only insert if the key does not already have a value*
```rust
    use std::collections::HashMap;

    let mut scores = HashMap::new();
    scores.insert(String::from("Blue"), 10);

    scores.entry(String::from("Yellow")).or_insert(50);
    scores.entry(String::from("Blue")).or_insert(50);

    println!("{scores:?}");
```

### How `or_insert` Works:
- The `or_insert` method on `Entry` returns a mutable reference to the value if the key already exists.
- If the key does not exist, it inserts the parameter as the new value and returns a mutable reference to that new value.
- This is much cleaner and safer than writing manual check-and-insert logic, and works nicely with Rust's borrow checker.

Running Listing 8-24 prints `{"Yellow": 50, "Blue": 10}`. The Yellow team gets added with `50` because it was missing, while the Blue team stays `10` because it already existed.

### Updating a Value Based on the Old Value

Another common task is looking up a key's value and updating it based on its previous value. For example, counting word frequencies in text:

**Listing 8-25:** *Counting occurrences of words using a hash map that stores words and counts*
```rust
    use std::collections::HashMap;

    let text = "hello world wonderful world";

    let mut map = HashMap::new();

    for word in text.split_whitespace() {
        let count = map.entry(word).or_insert(0);
        *count += 1;
    }

    println!("{map:?}");
```

This code prints `{"world": 2, "hello": 1, "wonderful": 1}`. 

### Explanation:
- `text.split_whitespace()` splits the text into word slices.
- `map.entry(word).or_insert(0)` checks if the word exists; if not, it inserts `0`. It returns a mutable reference (`&mut V`) to the count.
- `*count += 1;` dereferences `count` using the asterisk (`*`) to update the value.
- The reference goes out of scope at the end of the loop, keeping borrowing rules happy.

## Hashing Functions

By default, `HashMap` uses a hashing function called **SipHash**. SipHash protects against denial-of-service (DoS) attacks [^siphash]. 

While it is not the absolute fastest hashing algorithm, the security trade-off is well worth it. If your performance benchmarks show that the default hash function is too slow, you can switch to a different hasher.
- A **hasher** is any type that implements the `BuildHasher` trait (covered in Chapter 10).
- You can find pre-made hashers supporting various algorithms shared by other developers on [crates.io](https://crates.io/).

[^siphash]: [https://en.wikipedia.org/wiki/SipHash](https://en.wikipedia.org/wiki/SipHash)

## Summary

Vectors, strings, and hash maps give you the tools you need to store, access, and modify data in your Rust programs. Now you are ready to solve these exercises:

1. **Median and Mode:** Given a list of integers, use a vector to find the median (the middle value when sorted) and the mode (the value that appears most often; a hash map helps here).
2. **Pig Latin:** Convert strings to Pig Latin. Move the first consonant of each word to the end and add `ay` (e.g., *first* becomes *irst-fay*). If a word starts with a vowel, add `hay` to the end instead (e.g., *apple* becomes *apple-hay*). Remember to handle UTF-8 encoding correctly!
3. **Company Directory:** Using a hash map and vectors, create a text interface that lets a user add employee names to departments (e.g., "Add Sally to Engineering"). Then let the user list all people in a specific department or all employees sorted alphabetically by department.

The standard library documentation contains many more helpful methods for vectors, strings, and hash maps! Next up, we will dive into **error handling**.

[validating-references-with-lifetimes]: ch10-03-lifetime-syntax.html#validating-references-with-lifetimes
[access]: #accessing-values-in-a-hash-map
[traits]: ch10-02-traits.html
