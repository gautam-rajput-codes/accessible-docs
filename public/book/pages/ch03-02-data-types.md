# Data Types

> **In this page:**
> - Learn about Rust's static typing and type annotations.
> - Explore scalar data types like integers, floating-point numbers, Booleans, and characters.
> - Explore compound data types like tuples and arrays.

Every value in Rust has a specific **data type**. This tells Rust what kind of data the value is so the compiler knows how to handle it. 

Rust divides data types into two main subsets:
1. **Scalar** types
2. **Compound** types

## Static Typing and Type Annotations

Rust is a **statically typed** language. This means the compiler must know the types of all variables at compile time. 

Usually, the compiler can guess the type based on the value and how you use it. This is called **type inference**. 

However, when multiple types are possible, you must add a **type annotation**. For example, when converting a string to a number using `parse`:

```rust
let guess: u32 = "42".parse().expect("Not a number!");
```

If you leave out the `: u32` type annotation, Rust will show an error because it needs more information to know which number type you want:

```console
$ cargo build
   Compiling no_type_annotations v0.1.0 (file:///projects/no_type_annotations)
error[E0284]: type annotations needed
 --> src/main.rs:2:9
  |
2 |     let guess = "42".parse().expect("Not a number!");
  |         ^^^^^        ----- type must be known at this point
  |
  = note: cannot satisfy `<_ as FromStr>::Err == _`
  = note: the type must also implement `FromStr`
note: required by a bound in `core::str::<impl str>::parse`
 --> /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/core/src/str/mod.rs:2782:4
help: consider giving `guess` an explicit type
  |
2 |     let guess: /* Type */ = "42".parse().expect("Not a number!");
  |              ++++++++++++

For more information about this error, try `rustc --explain E0284`.
error: could not compile `no_type_annotations` (bin "no_type_annotations") due to 1 previous error
```

---

## Scalar Types

A **scalar** type represents a single value. Rust has four primary scalar types:
1. Integers
2. Floating-point numbers
3. Booleans
4. Characters

### Integer Types

An **integer** is a number without a fractional component (no decimal point). For example, `u32` is an integer type. 

- **Signed** integers can be positive or negative. Their names start with `i`.
- **Unsigned** integers can only be positive. Their names start with `u`.

Table 3-1 lists the built-in integer types in Rust:

**Table 3-1: Integer Types in Rust**

| Length  | Signed  | Unsigned |
| ------- | ------- | -------- |
| 8-bit   | `i8`    | `u8`     |
| 16-bit  | `i16`   | `u16`    |
| 32-bit  | `i32`   | `u32`    |
| 64-bit  | `i64`   | `u64`    |
| 128-bit | `i128`  | `u128`   |
| Architecture-dependent | `isize` | `usize`  |

#### Signed vs. Unsigned Numbers

- **Signed numbers** can store negative and positive values. They use a plus or minus sign. On paper, signed numbers use explicit signs. In computers, they are stored using a format called **two's complement**.
- **Unsigned numbers** can only store positive numbers. They do not need a sign.

Each signed type can store numbers from $-(2^{n - 1})$ to $2^{n - 1} - 1$, where $n$ is the number of bits. 
- For example, an `i8` stores numbers from $-128$ to $127$.

Each unsigned type can store numbers from $0$ to $2^n - 1$. 
- For example, a `u8` stores numbers from $0$ to $255$.

The `isize` and `usize` types depend on your computer's CPU architecture:
- 64 bits on a 64-bit computer.
- 32 bits on a 32-bit computer.

#### Integer Literals

You can write integer literals in different formats. You can also add a type suffix (like `57u8`) or use underscores (`_`) as visual separators to make large numbers easier to read.

**Table 3-2: Integer Literals in Rust**

| Number literals  | Example       |
| ---------------- | ------------- |
| Decimal          | `98_222`      |
| Hex              | `0xff`        |
| Octal            | `0o77`        |
| Binary           | `0b1111_0000` |
| Byte (`u8` only) | `b'A'`        |

If you are unsure which integer type to use, Rust's default is `i32`. You usually use `isize` or `usize` when indexing collections.

#### Integer Overflow

If you have a `u8` variable (which holds values from 0 to 255) and try to set it to `256`, **integer overflow** occurs. 

How Rust handles overflow depends on how you compile your code:
- **Debug mode:** Rust includes overflow checks. If overflow happens, your program **panics** at runtime (it exits with an error).
- **Release mode (`--release` flag):** Rust does *not* panic. Instead, it performs **two's complement wrapping**. Numbers wrap around to the minimum value. For example, `256` becomes `0`, `257` becomes `1`, and so on. The program continues running, but the variable will have an unexpected value. Relying on this wrapping behavior is considered a bug.

To handle overflow safely and explicitly, you can use standard library methods:
- `wrapping_*` methods (e.g., `wrapping_add`) to wrap in all modes.
- `checked_*` methods to return `None` if overflow occurs.
- `overflowing_*` methods to return the value and a Boolean indicating if overflow happened.
- `saturating_*` methods to stop at the minimum or maximum value.

---

### Floating-Point Types

**Floating-point numbers** are numbers with decimal points. Rust has two primitive floating-point types:
- `f32` (32 bits)
- `f64` (64 bits, the default type because it offers high precision while running just as fast as `f32` on modern CPUs)

All floating-point types are signed.

**Listing 3-1 (src/main.rs):** *Using floating-point numbers*
```rust
fn main() {
    let x = 2.0; // f64

    let y: f32 = 3.0; // f32
}
```

Floating-point numbers follow the IEEE-754 standard.

---

### Numeric Operations

Rust supports basic mathematical operations for all number types: addition, subtraction, multiplication, division, and remainder. 

**Listing 3-2 (src/main.rs):** *Using mathematical operators in let statements*
```rust
fn main() {
    // addition
    let sum = 5 + 10;

    // subtraction
    let difference = 95.5 - 4.3;

    // multiplication
    let product = 4 * 30;

    // division
    let quotient = 56.7 / 32.2;
    let truncated = -5 / 3; // Results in -1

    // remainder
    let remainder = 43 % 5;
}
```

Each math expression evaluates to a single value, which is stored in a variable.

---

### The Boolean Type

A **Boolean** type has two possible values: `true` and `false`. Booleans take up one byte of memory and use the `bool` keyword.

**Listing 3-3 (src/main.rs):** *Declaring Boolean values*
```rust
fn main() {
    let t = true;

    let f: bool = false; // with explicit type annotation
}
```

You mostly use Booleans in conditional expressions, like `if` statements.

---

### The Character Type

Rust's `char` type is its primary alphabetic type. You specify `char` literals using **single quotes** (unlike strings, which use double quotes).

**Listing 3-4 (src/main.rs):** *Declaring char values*
```rust
fn main() {
    let c = 'z';
    let z: char = 'ℤ'; // with explicit type annotation
    let heart_eyed_cat = '😻';
}
```

Rust's `char` type is **4 bytes** in size. It represents a **Unicode scalar value**, meaning it can store much more than simple ASCII characters. It supports accented letters, Chinese, Japanese, Korean characters, emojis, and zero-width spaces. 

Unicode scalar values range from `U+0000` to `U+D7FF` and `U+E000` to `U+10FFFF`.

---

## Compound Types

**Compound types** group multiple values into one single type. Rust has two primitive compound types:
1. Tuples
2. Arrays

### The Tuple Type

A **tuple** groups together several values of *different* or *same* types into one compound type. 
- Tuples have a **fixed length**: once declared, they cannot grow or shrink.

You create a tuple by writing a comma-separated list inside parentheses:

**Listing 3-5 (src/main.rs):** *Declaring a tuple with type annotations*
```rust
fn main() {
    let tup: (i32, f64, u8) = (500, 6.4, 1);
}
```

#### Destructuring Tuples

To get individual values out of a tuple, you can use pattern matching to **destructure** the tuple into separate variables:

**Listing 3-6 (src/main.rs):** *Destructuring a tuple into separate variables*
```rust
fn main() {
    let tup = (500, 6.4, 1);

    let (x, y, z) = tup;

    println!("The value of y is: {y}");
}
```

#### Accessing Elements Directly

You can also access tuple elements directly by using a period (`.`) followed by the index of the value, starting from `0`:

**Listing 3-7 (src/main.rs):** *Accessing tuple elements by index*
```rust
fn main() {
    let x: (i32, f64, u8) = (500, 6.4, 1);

    let five_hundred = x.0;

    let six_point_four = x.1;

    let one = x.2;
}
```

#### The Unit Type

An empty tuple `()` has a special name: the **unit** type. Both the value and the type are written `()`. It represents an empty value or an empty return type. Expressions implicitly return the unit value if they do not return anything else.

---

### The Array Type

An **array** is another way to group multiple values. 
- Unlike tuples, **every element in an array must have the same type**.
- Like tuples, **arrays have a fixed length** in Rust.

You write an array as a comma-separated list inside square brackets:

**Listing 3-8 (src/main.rs):** *Declaring an array*
```rust
fn main() {
    let a = [1, 2, 3, 4, 5];
}
```

#### When to Use Arrays vs. Vectors

Arrays allocate data on the stack. They are useful when you want a fixed number of elements. 

However, if you need a collection that can grow or shrink in size, use a standard library collection called a **vector**, which allocates data on the heap. If you aren't sure whether to use an array or a vector, use a vector.

You are more likely to use an array when the size never changes, such as the months of the year:

```rust
let months = ["January", "February", "March", "April", "May", "June", "July",
              "August", "September", "October", "November", "December"];
```

#### Writing Array Types

You write an array's type using square brackets containing the element type, a semicolon, and the number of elements:

```rust
let a: [i32; 5] = [1, 2, 3, 4, 5];
```

Here, `i32` is the type, and `5` is the length.

You can also initialize an array with the same value repeated:

```rust
let a = [3; 5];
```

This creates an array with 5 elements, all set to `3` (the same as writing `[3, 3, 3, 3, 3]`).

---

<a id="accessing-array-elements"></a>

### Array Element Access

Because an array is a single chunk of memory of a fixed size on the stack, you can access its elements using indexing:

**Listing 3-9 (src/main.rs):** *Accessing array elements by index*
```rust
fn main() {
    let a = [1, 2, 3, 4, 5];

    let first = a[0];
    let second = a[1];
}
```

Here, `a[0]` gets the first element (`1`), and `a[1]` gets the second element (`2`).

---

### Invalid Array Element Access

Let's see what happens if you try to access an element past the end of the array.

**Listing 3-10 (src/main.rs):** *Attempting to access an array element out of bounds*
*Note: This example does not compile yet.*
```rust
use std::io;

fn main() {
    let a = [1, 2, 3, 4, 5];

    println!("Please enter an array index.");

    let mut index = String::new();

    io::stdin()
        .read_line(&mut index)
        .expect("Failed to read line");

    let index: usize = index
        .trim()
        .parse()
        .expect("Index entered was not a number");

    let element = a[index];

    println!("The value of the element at index {index} is: {element}");
}
```

If you run this program and enter an index within bounds (like `0` to `4`), it prints the corresponding value. If you enter `10`, you will see this runtime error:

```console
thread 'main' panicked at src/main.rs:19:19:
index out of bounds: the len is 5 but the index is 10
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace
```

#### Why Rust Checks Array Bounds

When you use indexing, Rust checks at **runtime** that your index is less than the array length. If the index is too large, Rust **panics** and exits immediately. 

Many low-level languages do not perform this check, which can lead to security vulnerabilities by allowing access to invalid memory. Rust protects you by stopping execution safely.
