# yh

一个轻量的 Python 3.12 工具函数与单元测试示例项目。项目零第三方依赖，仅使用 Python 标准库，包含基础数值/字符串工具模块 `app.py` 及其 `unittest` 单元测试套件，并对边界条件与输入类型做了严格校验。

## 环境要求

- Python 3.10+（推荐 Python 3.12，使用 `int | float` 类型联合语法）
- 无需安装第三方依赖

## 目录结构

```text
.
├── README.md          # 项目说明、接口文档与使用示例
├── app.py             # 核心工具函数模块（add、is_even、reverse_string）
└── tests/
    └── test_app.py    # 基于 unittest 的单元测试（覆盖正常、边界与异常场景）
```

## API 文档

所有核心函数均定义在 `app.py` 中，并定义了数值类型别名 `Number: TypeAlias = int | float`：

### `add(a: Number, b: Number) -> Number`

返回两个有限实数的和（`a + b`，其中 `Number = int | float`）。

- **参数**：
  - `a`（`int | float`）：第一个加数，不接受 `bool`。
  - `b`（`int | float`）：第二个加数，不接受 `bool`。
- **返回值**：
  - `int | float`：`a` 与 `b` 的和。
- **边界条件与异常**：
  - 支持正数、负数、零（如 `0 + 0`、`0 + x`）、任意精度大整数与有限浮点数。
  - **抛出 `TypeError`**：当 `a` 或 `b` 为 `bool`（Python 中 `bool` 是 `int` 的子类，此处显式拒绝）或非 `int`/`float` 类型（如 `str`、`None`、`list` 等）时。
  - **抛出 `ValueError`**：当 `a` 或 `b` 为 `NaN`（`float("nan")`）或正负无穷（`float("inf")`、`float("-inf")`）时。

### `is_even(n: int) -> bool`

判断一个整数是否为偶数。

- **参数**：
  - `n`（`int`）：待判断的整数，不接受 `bool`。
- **返回值**：
  - `bool`：若 `n` 能被 `2` 整除则返回 `True`，否则返回 `False`。
- **边界条件与异常**：
  - 支持 `0`（返回 `True`）、正偶数、正奇数、负偶数、负奇数以及任意精度大整数。
  - **抛出 `TypeError`**：当 `n` 为 `bool`（`True`/`False`）或非 `int` 类型（如 `float`、`str`、`None` 等，即使是 `2.0` 也会被拒绝）时。

### `reverse_string(text: str) -> str`

返回输入字符串的反转结果。

- **参数**：
  - `text`（`str`）：待反转的字符串。
- **返回值**：
  - `str`：按字符逆序排列后的新字符串。
- **边界条件与异常**：
  - 支持空字符串 `""`、单字符、包含空格与标点符号的字符串、回文串，以及中文与 Unicode/Emoji 字符串。
  - **抛出 `TypeError`**：当 `text` 不是 `str` 类型（如 `None`、`int`、`list`、`bytes` 等）时。

## 使用与异常处理示例

以下示例可在仓库根目录直接运行（例如保存后执行或通过 `python3 -c` 运行）：

### 基础用法

```python
from app import add, is_even, reverse_string

print(add(2, 3))                  # 5
print(add(-1.5, 4.0))             # 2.5
print(is_even(0))                 # True
print(is_even(-5))                # False
print(reverse_string("Python 3")) # 3 nohtyP
print(reverse_string("你好世界"))   # 界世好你
```

### 异常处理示例

```python
from app import add, is_even, reverse_string

# 1. TypeError：向 add / is_even 传入 bool 或非数字/非整数，向 reverse_string 传入非字符串
invalid_type_calls = [
    ("add(True, 1)", lambda: add(True, 1)),
    ("add('1', 2)", lambda: add("1", 2)),
    ("is_even(False)", lambda: is_even(False)),
    ("is_even(2.0)", lambda: is_even(2.0)),
    ("reverse_string(123)", lambda: reverse_string(123)),
    ("reverse_string(None)", lambda: reverse_string(None)),
]

for desc, fn in invalid_type_calls:
    try:
        fn()
    except TypeError as exc:
        print(f"[TypeError] {desc} -> {exc}")

# 2. ValueError：向 add 传入 NaN 或正负无穷大
invalid_value_calls = [
    ("add(float('nan'), 1)", lambda: add(float("nan"), 1)),
    ("add(1, float('inf'))", lambda: add(1, float("inf"))),
    ("add(float('-inf'), 0)", lambda: add(float("-inf"), 0)),
]

for desc, fn in invalid_value_calls:
    try:
        fn()
    except ValueError as exc:
        print(f"[ValueError] {desc} -> {exc}")
```

## 运行测试

使用 Python 标准库 `unittest` 运行完整测试套件：

```bash
# 运行 tests 目录下的全部单元测试（详细输出）
python3 -m unittest discover -s tests -v

# 运行测试且不生成 __pycache__ 字节码缓存
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v

# 直接运行指定测试模块
python3 -m unittest tests.test_app -v

# 运行单个测试方法（示例）
python3 -m unittest tests.test_app.TestApp.test_add_integers_and_zero -v
```
