import type { PrepQuestion } from "./prepQuestions";

export const CODING_QUESTIONS: PrepQuestion[] = [
  {
    question: "Given an integer array and a target, return the indices of two values that add up to the target.",
    answer: "Use a Map to remember each number's index. For every value, look for the complement (target minus that value) before storing the current value.",
    explanation: "Checking the complement before inserting the current value prevents using the same array element twice. This is a common hash-map pattern for replacing a nested search.",
    code: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) return [seen.get(complement), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Determine whether two strings are anagrams, ignoring letter case.",
    answer: "Normalize both strings, count the frequency of each character in the first string, then subtract frequencies while scanning the second.",
    explanation: "Anagrams have the same character counts, not merely the same length. A frequency map avoids sorting and makes the comparison linear.",
    code: `function isAnagram(first, second) {
  const a = first.toLowerCase();
  const b = second.toLowerCase();
  if (a.length !== b.length) return false;
  const counts = new Map();
  for (const char of a) counts.set(char, (counts.get(char) || 0) + 1);
  for (const char of b) {
    if (!counts.has(char)) return false;
    counts.set(char, counts.get(char) - 1);
    if (counts.get(char) === 0) counts.delete(char);
  }
  return counts.size === 0;
}`,
    complexity: "Time O(n), space O(k), where k is the number of distinct characters.",
    category: "Coding & DSA",
  },
  {
    question: "Return true if an integer array contains any duplicate value.",
    answer: "Track values in a Set while scanning once. If a value is already present, the array contains a duplicate.",
    explanation: "A Set provides average constant-time membership checks and keeps the implementation simple. Mention the memory tradeoff compared with sorting in an interview.",
    code: `function containsDuplicate(nums) {
  const seen = new Set();
  for (const value of nums) {
    if (seen.has(value)) return true;
    seen.add(value);
  }
  return false;
}`,
    complexity: "Time O(n) average, space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Given daily stock prices, find the maximum profit from one buy followed by one sell.",
    answer: "Keep the lowest price seen so far and the best profit so far. For each price, calculate the profit from selling today before updating the minimum.",
    explanation: "The order matters: a sale must happen after its purchase. This single-pass approach replaces checking every pair of days.",
    code: `function maxProfit(prices) {
  let lowest = Infinity;
  let best = 0;
  for (const price of prices) {
    best = Math.max(best, price - lowest);
    lowest = Math.min(lowest, price);
  }
  return best;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "For each array position, return the product of every other value without using division.",
    answer: "Build prefix products from the left, then multiply by a running suffix product from the right.",
    explanation: "The prefix pass records the product before each index. The suffix pass adds the product after it, so zero values are handled naturally.",
    code: `function productExceptSelf(nums) {
  const result = Array(nums.length).fill(1);
  let prefix = 1;
  for (let i = 0; i < nums.length; i++) {
    result[i] = prefix;
    prefix *= nums[i];
  }
  let suffix = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    result[i] *= suffix;
    suffix *= nums[i];
  }
  return result;
}`,
    complexity: "Time O(n), extra space O(1) excluding the returned array.",
    category: "Coding & DSA",
  },
  {
    question: "Find the largest sum of any contiguous subarray.",
    answer: "Use Kadane's algorithm: at each number, choose between starting a new subarray or extending the current one, and keep the largest sum seen.",
    explanation: "A negative running sum can only make a future subarray worse, so it is safe to restart at the current number. Initializing from the first value also handles all-negative arrays.",
    code: `function maxSubArray(nums) {
  let current = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Move every zero in an array to the end while keeping the order of nonzero values.",
    answer: "Use a write index for the next nonzero position. Copy each nonzero value forward, then fill the remaining positions with zero.",
    explanation: "The write index only moves forward, so relative order is preserved and the array is changed in place.",
    code: `function moveZeroes(nums) {
  let write = 0;
  for (const value of nums) {
    if (value !== 0) nums[write++] = value;
  }
  while (write < nums.length) nums[write++] = 0;
  return nums;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Rotate an array to the right by k positions in place.",
    answer: "Reduce k modulo the array length, reverse the whole array, then reverse the first k values and the remainder.",
    explanation: "The three reversals move each value to its rotated position without allocating a second array. Handle an empty array before taking the modulo.",
    code: `function rotate(nums, k) {
  if (!nums.length) return nums;
  k %= nums.length;
  const reverse = (left, right) => {
    while (left < right) {
      [nums[left], nums[right]] = [nums[right], nums[left]];
      left++;
      right--;
    }
  };
  reverse(0, nums.length - 1);
  reverse(0, k - 1);
  reverse(k, nums.length - 1);
  return nums;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Merge a list of possibly overlapping intervals.",
    answer: "Sort intervals by start time. Add a new interval when it does not overlap the previous result; otherwise extend the previous end.",
    explanation: "After sorting, only the last merged interval can overlap the current one. Clarify whether touching endpoints count as overlapping for the particular problem.",
    code: `function mergeIntervals(intervals) {
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const interval of intervals) {
    const last = merged[merged.length - 1];
    if (!last || interval[0] > last[1]) merged.push([...interval]);
    else last[1] = Math.max(last[1], interval[1]);
  }
  return merged;
}`,
    complexity: "Time O(n log n), space O(n) for the returned intervals.",
    category: "Coding & DSA",
  },
  {
    question: "An array contains distinct numbers from 0 through n with one missing. Find the missing number.",
    answer: "XOR all array values and all expected values from 0 through n. Matching values cancel, leaving the missing value.",
    explanation: "XOR is associative and x XOR x equals zero, so this avoids integer-sum overflow and needs constant extra space.",
    code: `function missingNumber(nums) {
  let missing = nums.length;
  for (let i = 0; i < nums.length; i++) {
    missing ^= i ^ nums[i];
  }
  return missing;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Find the index of a target in a sorted array, or return -1 if it is absent.",
    answer: "Use binary search with inclusive left and right bounds. Compare the middle value with the target and discard the half that cannot contain it.",
    explanation: "The search range halves on every iteration. Updating bounds to middle plus or minus one guarantees progress and avoids an infinite loop.",
    code: `function binarySearch(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left <= right) {
    const middle = left + Math.floor((right - left) / 2);
    if (nums[middle] === target) return middle;
    if (nums[middle] < target) left = middle + 1;
    else right = middle - 1;
  }
  return -1;
}`,
    complexity: "Time O(log n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "In a sorted array with duplicates, return the first and last index of a target.",
    answer: "Run binary search twice: once biased left to find the first occurrence and once biased right to find the last.",
    explanation: "When a match is found, continue searching toward the relevant boundary instead of returning immediately. This remains logarithmic even with many duplicates.",
    code: `function searchRange(nums, target) {
  function bound(findFirst) {
    let left = 0, right = nums.length - 1, answer = -1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (nums[mid] === target) {
        answer = mid;
        if (findFirst) right = mid - 1;
        else left = mid + 1;
      } else if (nums[mid] < target) left = mid + 1;
      else right = mid - 1;
    }
    return answer;
  }
  return [bound(true), bound(false)];
}`,
    complexity: "Time O(log n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Search for a target in a sorted array that has been rotated at an unknown pivot.",
    answer: "At each binary-search step, identify which half is sorted. Check whether the target lies within that half and discard the other half.",
    explanation: "At least one half remains sorted after rotation. Its boundary values tell you whether it can contain the target.",
    code: `function searchRotated(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) return mid;
    if (nums[left] <= nums[mid]) {
      if (nums[left] <= target && target < nums[mid]) right = mid - 1;
      else left = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[right]) left = mid + 1;
      else right = mid - 1;
    }
  }
  return -1;
}`,
    complexity: "Time O(log n), space O(1), assuming distinct values.",
    category: "Coding & DSA",
  },
  {
    question: "Check whether a string is a palindrome after removing non-alphanumeric characters and ignoring case.",
    answer: "Use two pointers from both ends, skipping characters that are not letters or digits. Compare normalized characters and move inward.",
    explanation: "The two-pointer approach avoids allocating a cleaned copy. If Unicode letters matter, use Unicode-aware character checks rather than an ASCII-only expression.",
    code: `function isPalindrome(text) {
  let left = 0, right = text.length - 1;
  const isAlphaNumeric = (char) => /[a-z0-9]/i.test(char);
  while (left < right) {
    while (left < right && !isAlphaNumeric(text[left])) left++;
    while (left < right && !isAlphaNumeric(text[right])) right--;
    if (text[left].toLowerCase() !== text[right].toLowerCase()) return false;
    left++;
    right--;
  }
  return true;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Find the length of the longest substring with no repeated characters.",
    answer: "Maintain a sliding window and a Map of each character's latest index. When a repeated character is inside the window, move the left boundary past its previous position.",
    explanation: "The left boundary only moves forward, so each character is processed a constant number of times. Store the latest position to skip over duplicates efficiently.",
    code: `function lengthOfLongestSubstring(text) {
  const lastSeen = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < text.length; right++) {
    const char = text[right];
    if (lastSeen.has(char)) left = Math.max(left, lastSeen.get(char) + 1);
    lastSeen.set(char, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    complexity: "Time O(n), space O(k) for distinct characters in the window.",
    category: "Coding & DSA",
  },
  {
    question: "Group a list of words so that anagrams appear together.",
    answer: "Use a canonical key for each word, such as its sorted lowercase characters, and collect words in a Map by that key.",
    explanation: "Every anagram produces the same canonical key. Sorting each word is easy to explain; a 26-letter frequency signature can improve performance for restricted lowercase input.",
    code: `function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = word.toLowerCase().split("").sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}`,
    complexity: "Time O(n * m log m), where m is the average word length.",
    category: "Coding & DSA",
  },
  {
    question: "Find the longest common prefix shared by all strings in an array.",
    answer: "Start with the first string as the candidate prefix. Shorten it until every other string begins with it.",
    explanation: "The candidate can only shrink, so the algorithm stops once it matches all strings or becomes empty. Return an empty string for an empty input.",
    code: `function longestCommonPrefix(words) {
  if (!words.length) return "";
  let prefix = words[0];
  for (const word of words.slice(1)) {
    while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);
    if (!prefix) return "";
  }
  return prefix;
}`,
    complexity: "Time O(n * m), where m is the prefix length.",
    category: "Coding & DSA",
  },
  {
    question: "Reverse the order of words in a sentence and remove extra spaces.",
    answer: "Trim the input, split on one or more whitespace characters, reverse the words, and join them with one space.",
    explanation: "This approach handles leading, trailing, and repeated spaces. In a memory-constrained language, the same operation can be done in place with character-array reversals.",
    code: `function reverseWords(sentence) {
  return sentence.trim().split(/\\s+/).reverse().join(" ");
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Return the index of the first character that appears exactly once in a string.",
    answer: "Count each character in one pass, then scan the string again and return the first index with frequency one.",
    explanation: "Two passes keep the logic clear: the first establishes complete counts and the second preserves the original character order.",
    code: `function firstUniqueChar(text) {
  const counts = new Map();
  for (const char of text) counts.set(char, (counts.get(char) || 0) + 1);
  for (let i = 0; i < text.length; i++) {
    if (counts.get(text[i]) === 1) return i;
  }
  return -1;
}`,
    complexity: "Time O(n), space O(k) for distinct characters.",
    category: "Coding & DSA",
  },
  {
    question: "Determine whether brackets in a string are balanced and correctly nested.",
    answer: "Push opening brackets onto a stack. For each closing bracket, check that the stack's top is the matching opener; the stack must be empty at the end.",
    explanation: "A stack is appropriate because the most recently opened bracket must close first. Reject an unmatched closer immediately.",
    code: `function isValidBrackets(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const char of text) {
    if (char === "(" || char === "[" || char === "{") stack.push(char);
    else if (pairs[char] && stack.pop() !== pairs[char]) return false;
  }
  return stack.length === 0;
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Design a stack that supports push, pop, top, and retrieving the minimum in constant time.",
    answer: "Keep a second stack of minimum values. Push a value there whenever it is less than or equal to the current minimum, and remove it when that value is popped.",
    explanation: "The minimum stack stores the history needed to restore the previous minimum. Using less-than-or-equal handles duplicate minimum values correctly.",
    code: `class MinStack {
  constructor() { this.values = []; this.minimums = []; }
  push(value) {
    this.values.push(value);
    if (!this.minimums.length || value <= this.getMin()) this.minimums.push(value);
  }
  pop() {
    const value = this.values.pop();
    if (value === this.getMin()) this.minimums.pop();
    return value;
  }
  top() { return this.values[this.values.length - 1]; }
  getMin() { return this.minimums[this.minimums.length - 1]; }
}`,
    complexity: "All operations O(1) time; O(n) space.",
    category: "Coding & DSA",
  },
  {
    question: "Implement a first-in, first-out queue using two stacks.",
    answer: "Push new values onto an input stack. When removing or peeking, move values to an output stack only when it is empty.",
    explanation: "Each value moves from input to output at most once, so operations are amortized constant time even though an individual transfer can take linear time.",
    code: `class MyQueue {
  constructor() { this.input = []; this.output = []; }
  push(value) { this.input.push(value); }
  transfer() {
    if (!this.output.length) {
      while (this.input.length) this.output.push(this.input.pop());
    }
  }
  pop() { this.transfer(); return this.output.pop(); }
  peek() { this.transfer(); return this.output[this.output.length - 1]; }
  empty() { return !this.input.length && !this.output.length; }
}`,
    complexity: "Amortized O(1) per operation; O(n) space.",
    category: "Coding & DSA",
  },
  {
    question: "For each day's temperature, find how many days until a warmer temperature.",
    answer: "Keep indices of unresolved days in a decreasing-temperature stack. When a warmer day arrives, pop earlier indices and record the distance.",
    explanation: "Each index is pushed and popped once. The stack represents days that have not yet found their next warmer value.",
    code: `function dailyTemperatures(temps) {
  const answer = Array(temps.length).fill(0);
  const stack = [];
  for (let i = 0; i < temps.length; i++) {
    while (stack.length && temps[i] > temps[stack[stack.length - 1]]) {
      const previous = stack.pop();
      answer[previous] = i - previous;
    }
    stack.push(i);
  }
  return answer;
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "For every value in an array, find the next greater value to its right, or -1.",
    answer: "Scan from right to left with a monotonic stack. Remove values that are less than or equal to the current value; the top remaining value is the answer.",
    explanation: "Removed values can never be the next greater value for this position or any earlier position, so they do not need to be reconsidered.",
    code: `function nextGreaterValues(nums) {
  const answer = Array(nums.length).fill(-1);
  const stack = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    while (stack.length && stack[stack.length - 1] <= nums[i]) stack.pop();
    if (stack.length) answer[i] = stack[stack.length - 1];
    stack.push(nums[i]);
  }
  return answer;
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Reverse a singly linked list iteratively.",
    answer: "Walk through the list while keeping previous, current, and next pointers. Reverse the current node's link before advancing.",
    explanation: "Save the next pointer before changing the link or the rest of the list becomes unreachable. The previous pointer is the new head when traversal ends.",
    code: `function reverseList(head) {
  let previous = null;
  let current = head;
  while (current) {
    const next = current.next;
    current.next = previous;
    previous = current;
    current = next;
  }
  return previous;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Detect whether a singly linked list contains a cycle.",
    answer: "Use Floyd's slow and fast pointers. Move one pointer by one node and the other by two; if they meet, a cycle exists.",
    explanation: "Inside a cycle, the fast pointer gains one node per step on the slow pointer, so it must eventually catch up. No extra collection of visited nodes is needed.",
    code: `function hasCycle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Merge two sorted singly linked lists into one sorted list.",
    answer: "Use a dummy head and repeatedly attach the smaller current node from either list. Attach the remaining list after one side is empty.",
    explanation: "The dummy node removes special handling for the first element. Existing nodes are reused, so no new list nodes are required.",
    code: `function mergeTwoLists(first, second) {
  const dummy = { next: null };
  let tail = dummy;
  while (first && second) {
    if (first.val <= second.val) {
      tail.next = first; first = first.next;
    } else {
      tail.next = second; second = second.next;
    }
    tail = tail.next;
  }
  tail.next = first || second;
  return dummy.next;
}`,
    complexity: "Time O(m + n), space O(1) excluding reused nodes.",
    category: "Coding & DSA",
  },
  {
    question: "Remove the nth node from the end of a linked list in one pass.",
    answer: "Place a fast pointer n nodes ahead of a slow pointer, both starting at a dummy node. Move both until fast reaches the end, then skip the node after slow.",
    explanation: "The fixed gap makes slow stop immediately before the target. A dummy node also handles removing the head.",
    code: `function removeNthFromEnd(head, n) {
  const dummy = { next: head };
  let fast = dummy, slow = dummy;
  for (let i = 0; i < n; i++) fast = fast.next;
  while (fast.next) {
    fast = fast.next;
    slow = slow.next;
  }
  slow.next = slow.next.next;
  return dummy.next;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Implement an LRU cache with get and put operations in constant time.",
    answer: "Use a Map for lookup and insertion order. On access, delete and reinsert the key to mark it most recently used; remove the oldest Map key when capacity is exceeded.",
    explanation: "JavaScript Maps preserve insertion order, which can represent recency. In languages without this behavior, use a hash map plus a doubly linked list.",
    code: `class LRUCache {
  constructor(capacity) { this.capacity = capacity; this.items = new Map(); }
  get(key) {
    if (!this.items.has(key)) return -1;
    const value = this.items.get(key);
    this.items.delete(key);
    this.items.set(key, value);
    return value;
  }
  put(key, value) {
    this.items.delete(key);
    this.items.set(key, value);
    if (this.items.size > this.capacity) {
      this.items.delete(this.items.keys().next().value);
    }
  }
}`,
    complexity: "Average O(1) get/put time; O(capacity) space.",
    category: "Coding & DSA",
  },
  {
    question: "Find the maximum depth of a binary tree.",
    answer: "Use recursion: an empty node has depth zero, otherwise return one plus the larger depth of its left and right subtrees.",
    explanation: "Every node contributes one level. For a very deep unbalanced tree, an iterative breadth-first traversal avoids call-stack limits.",
    code: `function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
    complexity: "Time O(n), recursion space O(h), where h is tree height.",
    category: "Coding & DSA",
  },
  {
    question: "Return the level-order traversal of a binary tree.",
    answer: "Use a queue. For each iteration, process exactly the number of nodes currently in the queue; those nodes form one level.",
    explanation: "Capturing the queue length before processing a level separates levels without storing depth on every node.",
    code: `function levelOrder(root) {
  if (!root) return [];
  const result = [], queue = [root];
  for (let head = 0; head < queue.length;) {
    const size = queue.length - head, level = [];
    for (let i = 0; i < size; i++) {
      const node = queue[head++];
      level.push(node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);
  }
  return result;
}`,
    complexity: "Time O(n), space O(w), where w is maximum tree width.",
    category: "Coding & DSA",
  },
  {
    question: "Validate whether a binary tree satisfies binary search tree ordering.",
    answer: "Traverse with an allowed lower and upper bound. Each left child must be below its parent and each right child above it, while retaining ancestor bounds.",
    explanation: "Checking only a node against its immediate children misses violations deeper in the tree. Define whether duplicate keys are allowed and adjust strict comparisons accordingly.",
    code: `function isValidBST(root, low = -Infinity, high = Infinity) {
  if (!root) return true;
  if (root.val <= low || root.val >= high) return false;
  return isValidBST(root.left, low, root.val) &&
    isValidBST(root.right, root.val, high);
}`,
    complexity: "Time O(n), recursion space O(h).",
    category: "Coding & DSA",
  },
  {
    question: "Find the lowest common ancestor of two nodes in a binary search tree.",
    answer: "Starting at the root, move left if both target values are smaller and right if both are larger. The first node where their paths split is the lowest common ancestor.",
    explanation: "BST ordering lets the search follow one path rather than scan the entire tree. This version assumes both targets exist in the tree.",
    code: `function lowestCommonAncestor(root, first, second) {
  let node = root;
  while (node) {
    if (first.val < node.val && second.val < node.val) node = node.left;
    else if (first.val > node.val && second.val > node.val) node = node.right;
    else return node;
  }
  return null;
}`,
    complexity: "Time O(h), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Invert a binary tree by swapping the left and right subtrees at every node.",
    answer: "Recursively invert the children, then swap them. Return the root after all descendants are processed.",
    explanation: "Each node is visited once. The operation changes the tree in place, so no second tree is necessary.",
    code: `function invertTree(root) {
  if (!root) return null;
  [root.left, root.right] = [invertTree(root.right), invertTree(root.left)];
  return root;
}`,
    complexity: "Time O(n), recursion space O(h).",
    category: "Coding & DSA",
  },
  {
    question: "Count the number of islands in a grid of '1' land and '0' water.",
    answer: "Scan each cell. When unvisited land is found, increment the count and run DFS or BFS to mark all connected land as visited.",
    explanation: "Mark cells when they are added to the traversal, not afterward, to avoid repeated work. Four-direction adjacency should be confirmed from the problem statement.",
    code: `function numIslands(grid) {
  if (!grid.length) return 0;
  const rows = grid.length, cols = grid[0].length;
  let count = 0;
  function visit(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0";
    visit(r + 1, c); visit(r - 1, c); visit(r, c + 1); visit(r, c - 1);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (grid[r][c] === "1") { count++; visit(r, c); }
  }
  return count;
}`,
    complexity: "Time O(rows * columns), recursion space O(rows * columns) worst case.",
    category: "Coding & DSA",
  },
  {
    question: "Deep-copy an undirected graph, including cycles.",
    answer: "Use a Map from each original node to its clone. Traverse with DFS or BFS, creating a clone before visiting its neighbors.",
    explanation: "The map prevents infinite recursion on cycles and ensures shared neighbors point to the same cloned node rather than duplicate clones.",
    code: `function cloneGraph(node) {
  if (!node) return null;
  const clones = new Map();
  function copy(current) {
    if (clones.has(current)) return clones.get(current);
    const clone = { val: current.val, neighbors: [] };
    clones.set(current, clone);
    clone.neighbors = current.neighbors.map(copy);
    return clone;
  }
  return copy(node);
}`,
    complexity: "Time O(V + E), space O(V).",
    category: "Coding & DSA",
  },
  {
    question: "Given course prerequisites, determine whether all courses can be completed.",
    answer: "Build a directed graph and compute each course's incoming-edge count. Repeatedly process courses with zero prerequisites; all courses are possible if every node is processed.",
    explanation: "This is Kahn's topological-sort algorithm. Any nodes left over belong to or depend on a directed cycle.",
    code: `function canFinish(courseCount, prerequisites) {
  const graph = Array.from({ length: courseCount }, () => []);
  const indegree = Array(courseCount).fill(0);
  for (const [course, prerequisite] of prerequisites) {
    graph[prerequisite].push(course);
    indegree[course]++;
  }
  const queue = [];
  indegree.forEach((value, i) => { if (value === 0) queue.push(i); });
  let completed = 0;
  for (let head = 0; head < queue.length; head++) {
    const course = queue[head];
    completed++;
    for (const next of graph[course]) if (--indegree[next] === 0) queue.push(next);
  }
  return completed === courseCount;
}`,
    complexity: "Time O(V + E), space O(V + E).",
    category: "Coding & DSA",
  },
  {
    question: "Return the k most frequent values in an integer array.",
    answer: "Count frequencies, then place values into buckets indexed by frequency. Read buckets from highest frequency downward until k values are collected.",
    explanation: "The maximum frequency is n, so bucket sorting avoids sorting all distinct values. For large sparse frequency ranges, a min-heap of size k is another good option.",
    code: `function topKFrequent(nums, k) {
  const counts = new Map();
  for (const value of nums) counts.set(value, (counts.get(value) || 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [value, count] of counts) buckets[count].push(value);
  const result = [];
  for (let count = buckets.length - 1; count > 0 && result.length < k; count--) {
    result.push(...buckets[count]);
  }
  return result.slice(0, k);
}`,
    complexity: "Time O(n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Find the kth largest value in an unsorted array.",
    answer: "Sort a copy of the array in descending order and return the value at index k - 1. For very large arrays, a min-heap of size k avoids sorting every value.",
    explanation: "The sorted solution is short and easy to verify. In an interview, explain the heap optimization: keep only the k largest values seen so far, with the kth largest at the heap root.",
    code: `function findKthLargest(nums, k) {
  const values = [...nums].sort((a, b) => b - a);
  return values[k - 1];
}`,
    complexity: "This concise version is O(n log n) time and O(n) space; a size-k heap uses O(n log k).",
    category: "Coding & DSA",
  },
  {
    question: "Merge k sorted linked lists into one sorted list.",
    answer: "Use a min-heap containing the current head of each list. Repeatedly remove the smallest node, append it, and add that node's next value.",
    explanation: "Only one candidate from each list needs to be considered at a time. Pairwise divide-and-conquer merging is a practical alternative when a heap library is unavailable.",
    code: `function mergeKLists(lists) {
  function merge(a, b) {
    const dummy = { next: null };
    let tail = dummy;
    while (a && b) {
      if (a.val <= b.val) { tail.next = a; a = a.next; }
      else { tail.next = b; b = b.next; }
      tail = tail.next;
    }
    tail.next = a || b;
    return dummy.next;
  }
  let step = 1;
  while (step < lists.length) {
    for (let i = 0; i + step < lists.length; i += step * 2) {
      lists[i] = merge(lists[i], lists[i + step]);
    }
    step *= 2;
  }
  return lists[0] || null;
}`,
    complexity: "Time O(N log k), space O(1) excluding the reused nodes.",
    category: "Coding & DSA",
  },
  {
    question: "Count the number of distinct ways to climb n stairs when each move is one or two steps.",
    answer: "Use the Fibonacci recurrence: ways[n] equals ways[n - 1] plus ways[n - 2]. Keep only the previous two values.",
    explanation: "The final move must be either one step from n-1 or two steps from n-2. This reduces the classic dynamic-programming table to constant space.",
    code: `function climbStairs(n) {
  let oneStepBefore = 1, twoStepsBefore = 1;
  for (let step = 2; step <= n; step++) {
    [oneStepBefore, twoStepsBefore] = [oneStepBefore + twoStepsBefore, oneStepBefore];
  }
  return oneStepBefore;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Find the minimum number of coins needed to make a target amount, or return -1.",
    answer: "Use bottom-up dynamic programming. For every amount, try every coin and keep the smallest previous answer plus one.",
    explanation: "Build amounts from zero upward so each transition uses a solved smaller subproblem. Initialize unreachable amounts to a sentinel larger than any valid answer.",
    code: `function coinChange(coins, amount) {
  const dp = Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let value = 1; value <= amount; value++) {
    for (const coin of coins) {
      if (coin <= value) dp[value] = Math.min(dp[value], dp[value - coin] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
    complexity: "Time O(amount * numberOfCoins), space O(amount).",
    category: "Coding & DSA",
  },
  {
    question: "Find the maximum amount that can be robbed from houses in a row without robbing adjacent houses.",
    answer: "For each house, choose between skipping it and taking its value plus the best amount from two houses back. Keep only the previous two results.",
    explanation: "The recurrence captures the only two choices at each index. Initializing both values to zero handles empty input and a single negative or zero value.",
    code: `function rob(nums) {
  let twoBack = 0, oneBack = 0;
  for (const value of nums) {
    const current = Math.max(oneBack, twoBack + value);
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Count paths from the top-left to bottom-right of a grid when only moving right or down.",
    answer: "Use one row of dynamic-programming values. Each cell's paths equal paths from above plus paths from the left.",
    explanation: "The row is updated left to right, so the value above is from the prior row and the value to the left is already current.",
    code: `function uniquePaths(rows, cols) {
  const dp = Array(cols).fill(1);
  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) dp[c] += dp[c - 1];
  }
  return dp[cols - 1];
}`,
    complexity: "Time O(rows * columns), space O(columns).",
    category: "Coding & DSA",
  },
  {
    question: "Find the length of the longest strictly increasing subsequence.",
    answer: "Maintain a tails array where each position stores the smallest tail value for an increasing subsequence of that length. Binary-search tails for each number.",
    explanation: "The tails array is not necessarily a subsequence itself, but its length equals the longest subsequence length. Replacing a tail with a smaller value keeps future extensions possible.",
    code: `function lengthOfLIS(nums) {
  const tails = [];
  for (const value of nums) {
    let left = 0, right = tails.length;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      if (tails[mid] < value) left = mid + 1;
      else right = mid;
    }
    tails[left] = value;
  }
  return tails.length;
}`,
    complexity: "Time O(n log n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Determine whether a string can be segmented into dictionary words.",
    answer: "Let dp[i] mean the prefix ending at i can be segmented. For every reachable prefix, try dictionary words that match the following characters.",
    explanation: "The dynamic-programming state records whether a boundary is valid, allowing a solution to combine multiple dictionary words instead of using a greedy longest match.",
    code: `function wordBreak(text, words) {
  const dictionary = new Set(words);
  const dp = Array(text.length + 1).fill(false);
  dp[0] = true;
  for (let end = 1; end <= text.length; end++) {
    for (let start = 0; start < end; start++) {
      if (dp[start] && dictionary.has(text.slice(start, end))) {
        dp[end] = true;
        break;
      }
    }
  }
  return dp[text.length];
}`,
    complexity: "Time O(n^2) substring checks, space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Find the minimum number of single-character insertions, deletions, and replacements to convert one word into another.",
    answer: "Use a dynamic-programming table over prefixes of both words. Matching characters inherit the diagonal; different characters cost one plus the minimum of insert, delete, or replace.",
    explanation: "Each transition models the last edit used to reach the current pair of prefixes. A single row can reduce memory when only the final distance is needed.",
    code: `function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let i = 1; i <= b.length; i++) {
    let diagonal = dp[0];
    dp[0] = i;
    for (let j = 1; j <= a.length; j++) {
      const above = dp[j];
      dp[j] = a[j - 1] === b[i - 1]
        ? diagonal
        : 1 + Math.min(dp[j], dp[j - 1], diagonal);
      diagonal = above;
    }
  }
  return dp[a.length];
}`,
    complexity: "Time O(m * n), space O(n).",
    category: "Coding & DSA",
  },
  {
    question: "Given vertical lines at array positions, find the pair that holds the most water.",
    answer: "Start with the widest pair of lines. Calculate area, then move the pointer at the shorter line inward.",
    explanation: "Moving the taller line cannot improve the limiting height while it reduces width. The shorter line is the only side that might reveal a taller boundary.",
    code: `function maxArea(heights) {
  let left = 0, right = heights.length - 1, best = 0;
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(heights[left], heights[right]));
    if (heights[left] < heights[right]) left++;
    else right--;
  }
  return best;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Given bar heights, calculate how much rainwater can be trapped between them.",
    answer: "Use two pointers with left and right maximum heights. Advance the side with the smaller maximum and add the difference between that maximum and the current bar.",
    explanation: "The smaller boundary determines the water level at that side, so its contribution is known without inspecting the other side further.",
    code: `function trap(height) {
  let left = 0, right = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (left < right) {
    if (height[left] < height[right]) {
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left++];
    } else {
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right--];
    }
  }
  return water;
}`,
    complexity: "Time O(n), space O(1).",
    category: "Coding & DSA",
  },
  {
    question: "Design a Trie that supports inserting words, exact-word search, and prefix search.",
    answer: "Represent each node with a map of character children and a terminal flag. Insert or traverse one character at a time, marking the final node as a complete word.",
    explanation: "Trie lookups depend on word length rather than the number of stored words. Separate exact search from prefix search so a shared prefix is not mistaken for a full word.",
    code: `class TrieNode {
  constructor() { this.children = new Map(); this.isWord = false; }
}
class Trie {
  constructor() { this.root = new TrieNode(); }
  insert(word) {
    let node = this.root;
    for (const char of word) {
      if (!node.children.has(char)) node.children.set(char, new TrieNode());
      node = node.children.get(char);
    }
    node.isWord = true;
  }
  find(text) {
    let node = this.root;
    for (const char of text) {
      if (!node.children.has(char)) return null;
      node = node.children.get(char);
    }
    return node;
  }
  search(word) { return this.find(word)?.isWord ?? false; }
  startsWith(prefix) { return this.find(prefix) !== null; }
}`,
    complexity: "Insert/search/prefix: O(L) time, O(total characters) space.",
    category: "Coding & DSA",
  },
];

export const SYSTEM_DESIGN_QUESTIONS: PrepQuestion[] = [
  {
    question: "Design a URL-shortening service that supports creating short links and redirecting users.",
    answer: "Separate link creation from redirect reads. Generate a collision-safe short code, store it with the destination and expiry, and serve redirects from a low-latency key-value store backed by durable storage.",
    explanation: "Discuss expected read/write volume, code generation, collision handling, cache invalidation, abuse prevention, analytics, and how expired links are removed. A good design starts by clarifying scale and product requirements.",
    category: "System Design",
  },
  {
    question: "Design a notification service that delivers email, SMS, and push messages reliably.",
    answer: "Accept a validated request, persist it, and enqueue delivery work. Workers route by channel, retry transient failures with backoff, deduplicate using an idempotency key, and send permanent failures to a dead-letter queue.",
    explanation: "Cover user preferences, rate limits, provider outages, delivery status, priority, observability, and data privacy. Queueing decouples user requests from slow external providers.",
    category: "System Design",
  },
  {
    question: "How would you design a rate limiter for a public API?",
    answer: "Choose a policy such as token bucket, identify clients by authenticated identity or API key, and enforce limits in a shared store so all service instances agree. Return a clear 429 response and reset guidance.",
    explanation: "Discuss burst allowance, distributed consistency, key expiration, clock behavior, and protection from spoofed client identifiers. A local in-memory counter is insufficient when traffic is distributed across instances.",
    category: "System Design",
  },
  {
    question: "Design a news feed for a social application.",
    answer: "Store posts separately from feed entries, then choose fan-out-on-write for normal users and fan-out-on-read for very high-follower accounts. Merge candidate posts, apply visibility rules, rank them, and paginate with cursors.",
    explanation: "Clarify freshness, ranking, privacy, deletion, and expected follower distribution. Hybrid fan-out avoids writing a popular creator's post into millions of feeds synchronously.",
    category: "System Design",
  },
  {
    question: "Design a file-upload service for large files.",
    answer: "Upload directly to object storage using short-lived signed URLs, preferably in resumable chunks. Validate metadata and content after upload, scan files, then publish the asset only after processing succeeds.",
    explanation: "Discuss chunk retries, checksum validation, access control, lifecycle policies, malware scanning, and cleanup of abandoned uploads. Keeping file bytes off the application server reduces bandwidth pressure.",
    category: "System Design",
  },
  {
    question: "How would you make a web service highly available during instance or zone failures?",
    answer: "Run stateless instances across multiple availability zones behind health-checked load balancing. Replicate durable state, define failover behavior, and test recovery through staged failure exercises.",
    explanation: "State the availability target and acceptable recovery time first. Include dependency health, graceful degradation, backups, deployment rollback, and monitoring rather than relying only on extra servers.",
    category: "System Design",
  },
  {
    question: "Design a search-autocomplete service.",
    answer: "Normalize and index popular prefixes, return a small ranked set after each debounced query, and cache common prefixes. Keep the index updated asynchronously and fall back to regular search when a prefix has no useful suggestions.",
    explanation: "Discuss latency budgets, typo handling, personalization, language, privacy, and how suggestions are ranked. Debouncing reduces unnecessary requests but should not make typing feel delayed.",
    category: "System Design",
  },
  {
    question: "How would you design an event-driven order-processing workflow?",
    answer: "Persist the order and an outbox event in one database transaction. A publisher sends the event to a broker; idempotent consumers process payment, inventory, and shipping through explicit states and compensating actions.",
    explanation: "Message delivery is commonly at least once, so consumers must tolerate duplicates. Explain ordering requirements, retries, dead-letter handling, and how operators inspect stuck orders.",
    category: "System Design",
  },
  {
    question: "Design a metrics and alerting pipeline for application services.",
    answer: "Collect bounded-cardinality metrics from services and infrastructure, aggregate them into time series, and define alerts around user-impacting symptoms such as latency and error rate.",
    explanation: "Explain sampling and retention, dashboards, service-level objectives, alert ownership, and how to avoid high-cardinality labels. Alerts should lead to an actionable response rather than merely report activity.",
    category: "System Design",
  },
  {
    question: "How would you design a cache for frequently read product data?",
    answer: "Use a cache-aside pattern with keys that include the product and relevant locale or variant. Set a bounded TTL, invalidate or update on writes, and fall back to the source of truth on misses.",
    explanation: "Discuss stale-data tolerance, stampede prevention, negative caching, eviction, and sensitive fields. Measure hit rate and latency to confirm that the cache improves the system.",
    category: "System Design",
  },
];

export const SQL_QUESTIONS: PrepQuestion[] = [
  {
    question: "Write a query to find the second-highest distinct salary in an employees table.",
    answer: "Use a descending rank over distinct salaries and select rank two. This avoids returning a duplicate salary as the second result.",
    explanation: "Clarify whether ties should share a rank and what to return when there is no second distinct salary.",
    code: `SELECT salary
FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank
  FROM employees
) ranked
WHERE salary_rank = 2;`,
    complexity: "The database cost depends on the salary index and execution plan.",
    category: "SQL & Databases",
  },
  {
    question: "Find customers who have never placed an order.",
    answer: "Use a LEFT JOIN from customers to orders and keep rows where no matching order exists. A NOT EXISTS subquery is another clear option.",
    explanation: "Do not filter the right-side table in a way that turns the outer join into an inner join. Match using the actual customer key.",
    code: `SELECT c.id, c.name
FROM customers AS c
WHERE NOT EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.customer_id = c.id
);`,
    category: "SQL & Databases",
  },
  {
    question: "Return the top three products by revenue in each category.",
    answer: "Aggregate revenue per category and product, then rank products within each category with a window function.",
    explanation: "Use DENSE_RANK when ties should all appear; use ROW_NUMBER when exactly three rows per category are required.",
    code: `WITH product_sales AS (
  SELECT p.category_id, p.id, p.name, SUM(oi.quantity * oi.unit_price) AS revenue
  FROM products p
  JOIN order_items oi ON oi.product_id = p.id
  GROUP BY p.category_id, p.id, p.name
), ranked AS (
  SELECT *, DENSE_RANK() OVER (
    PARTITION BY category_id ORDER BY revenue DESC
  ) AS position
  FROM product_sales
)
SELECT category_id, id, name, revenue
FROM ranked
WHERE position <= 3;`,
    category: "SQL & Databases",
  },
  {
    question: "Explain the difference between INNER JOIN and LEFT JOIN.",
    answer: "INNER JOIN returns only rows with a match on both sides. LEFT JOIN returns every left-side row and fills right-side columns with NULL where no match exists.",
    explanation: "Choose the join based on whether unmatched left records matter, then verify the result with a small example containing a missing relationship.",
    category: "SQL & Databases",
  },
  {
    question: "Find duplicate email addresses in a users table.",
    answer: "Group by normalized email and keep groups with a count greater than one.",
    explanation: "Normalize case and whitespace consistently if the application's email comparison is case-insensitive. Decide whether NULL values should be excluded.",
    code: `SELECT LOWER(TRIM(email)) AS normalized_email, COUNT(*) AS occurrences
FROM users
WHERE email IS NOT NULL
GROUP BY LOWER(TRIM(email))
HAVING COUNT(*) > 1;`,
    category: "SQL & Databases",
  },
  {
    question: "Calculate a running total of sales for each account by transaction date.",
    answer: "Use SUM as a window function partitioned by account and ordered by transaction time. Add a stable tie-breaker to the ordering.",
    explanation: "A window function keeps each transaction row while adding its cumulative total, unlike GROUP BY which collapses rows.",
    code: `SELECT account_id, transaction_id, occurred_at, amount,
  SUM(amount) OVER (
    PARTITION BY account_id
    ORDER BY occurred_at, transaction_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_total
FROM transactions;`,
    category: "SQL & Databases",
  },
  {
    question: "When would you add a composite database index, and how does column order matter?",
    answer: "Add a composite index when measured queries frequently filter or sort by the same set of columns. Put columns used by equality filters before range or ordering columns when that matches the workload.",
    explanation: "Indexes speed reads but add storage and write cost. Validate with the query plan and representative data rather than creating indexes speculatively.",
    category: "SQL & Databases",
  },
  {
    question: "Explain database normalization and when denormalization may be justified.",
    answer: "Normalization separates facts into related tables to reduce duplication and update anomalies. Denormalization duplicates or precomputes data to improve a measured read path when the consistency cost is understood.",
    explanation: "Describe the source of truth and how updates remain correct. Denormalization is a tradeoff, not a default performance fix.",
    category: "SQL & Databases",
  },
  {
    question: "How do you safely update a large table without holding a long transaction?",
    answer: "Process records in bounded batches using a stable key range, make each batch idempotent, and monitor lock duration and replica lag. Pause or resume safely based on operational limits.",
    explanation: "A migration should have a backfill plan, validation query, rollback or forward-fix strategy, and compatibility with application versions during deployment.",
    category: "SQL & Databases",
  },
  {
    question: "Explain the purpose of a database transaction and ACID properties.",
    answer: "A transaction groups related changes so they commit or roll back together. ACID describes atomicity, consistency, isolation, and durability guarantees.",
    explanation: "Give a concrete example such as transferring funds: both account updates must succeed together, constraints must remain valid, concurrent transfers must not corrupt balances, and committed changes must survive failure.",
    category: "SQL & Databases",
  },
];
