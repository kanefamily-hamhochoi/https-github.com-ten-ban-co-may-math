// Nội dung bài học Toán 7 (Kết nối tri thức với cuộc sống) — Chương I đến V.
// Cú pháp chữ: [[a/b]] = phân số xếp chồng, **chữ** = in đậm (xem components/MathText.jsx).
// Đáp án số được test tự động trong src/__tests__/lessons.test.jsx.

const chapters = [
  {
    id: 1,
    title: 'Chương I: Số hữu tỉ',
    icon: '➗',
    intro: 'Số hữu tỉ là các số viết được dưới dạng phân số. Chương này giúp con cộng, trừ, nhân, chia phân số (kể cả số âm), tính lũy thừa và tìm x bằng quy tắc chuyển vế.',
    sections: [
      {
        title: '1. Số hữu tỉ là gì?',
        explain: [
          'Số hữu tỉ là số viết được dưới dạng phân số [[a/b]] với a, b là số nguyên và b ≠ 0.',
          'Ví dụ: 0,5 = [[1/2]]; −3 = [[−3/1]]; 1,25 = [[5/4]]. Tập hợp các số hữu tỉ kí hiệu là **ℚ**.',
          'Mỗi số hữu tỉ được biểu diễn bởi một điểm trên trục số. Số âm nằm bên trái số 0, số dương nằm bên phải.',
        ],
        figure: {
          type: 'numberLine', min: -2, max: 2, den: 4,
          points: [{ value: '-3/4', label: '−3/4' }, { value: '1/2', label: '1/2' }, { value: '5/4', label: '5/4' }],
          caption: 'Đoạn đơn vị được chia thành 4 phần bằng nhau',
        },
        examples: [
          {
            problem: 'Biểu diễn số [[−3/4]] trên trục số.',
            steps: [
              'Mẫu số là 4 nên chia đoạn từ 0 đến 1 thành **4 phần bằng nhau**. Mỗi phần là [[1/4]].',
              'Số âm nằm bên **trái** số 0.',
              'Từ 0 đi sang trái **3 phần**: đó là điểm [[−3/4]] (chấm đỏ trên hình).',
            ],
            answer: 'Điểm [[−3/4]] nằm giữa −1 và 0, cách 0 ba vạch.',
          },
          {
            problem: 'So sánh [[−2/3]] và [[−3/4]].',
            steps: [
              'Quy đồng mẫu số chung là 12: [[−2/3]] = [[−8/12]] và [[−3/4]] = [[−9/12]].',
              'Vì −8 > −9 nên [[−8/12]] > [[−9/12]].',
            ],
            answer: '[[−2/3]] > [[−3/4]]',
          },
        ],
      },
      {
        title: '2. Cộng, trừ, nhân, chia số hữu tỉ',
        explain: [
          '**Cộng, trừ:** quy đồng mẫu số rồi cộng (trừ) các tử số, giữ nguyên mẫu.',
          '**Nhân:** tử nhân tử, mẫu nhân mẫu: [[a/b]] · [[c/d]] = [[a·c/b·d]].',
          '**Chia:** nhân với số nghịch đảo: [[a/b]] : [[c/d]] = [[a/b]] · [[d/c]].',
          'Quy tắc dấu: (−) · (−) = (+); (−) · (+) = (−). Nhớ rút gọn kết quả!',
        ],
        examples: [
          {
            problem: 'Tính [[2/3]] + ([[−1/4]]).',
            steps: [
              'Mẫu số chung của 3 và 4 là 12.',
              '[[2/3]] = [[8/12]]; [[−1/4]] = [[−3/12]].',
              '[[8/12]] + [[−3/12]] = [[8 − 3/12]] = [[5/12]].',
            ],
            answer: '[[5/12]]',
          },
          {
            problem: 'Tính [[3/4]] : ([[−9/8]]).',
            steps: [
              'Chia cho [[−9/8]] là nhân với số nghịch đảo [[−8/9]].',
              '[[3/4]] · [[−8/9]] = [[3 · (−8)/4 · 9]] = [[−24/36]].',
              'Rút gọn (chia cả tử và mẫu cho 12): [[−24/36]] = [[−2/3]].',
            ],
            answer: '[[−2/3]]',
          },
        ],
      },
      {
        title: '3. Lũy thừa của một số hữu tỉ',
        explain: [
          'xⁿ là tích của n thừa số x: xⁿ = x · x · … · x (n thừa số).',
          'Quy tắc: xᵐ · xⁿ = xᵐ⁺ⁿ;  xᵐ : xⁿ = xᵐ⁻ⁿ (x ≠ 0, m ≥ n);  (xᵐ)ⁿ = xᵐ·ⁿ.',
          'Lũy thừa của phân số: ([[a/b]])ⁿ = [[aⁿ/bⁿ]]. Số âm mũ chẵn ra số dương, mũ lẻ ra số âm.',
        ],
        examples: [
          {
            problem: 'Tính ([[−1/2]])³.',
            steps: [
              '([[−1/2]])³ = ([[−1/2]]) · ([[−1/2]]) · ([[−1/2]]).',
              'Mũ lẻ (3) nên kết quả mang dấu âm; 1³ = 1 và 2³ = 8.',
            ],
            answer: '[[−1/8]]',
          },
          {
            problem: 'Viết gọn 3⁴ · 3² dưới dạng một lũy thừa.',
            steps: ['Cùng cơ số 3 nên cộng số mũ: 4 + 2 = 6.'],
            answer: '3⁶',
          },
        ],
      },
      {
        title: '4. Quy tắc chuyển vế — tìm x',
        explain: [
          'Khi chuyển một số hạng từ vế này sang vế kia của đẳng thức, ta phải **đổi dấu** số hạng đó: dấu "+" thành "−", dấu "−" thành "+".',
          'x + a = b  ⇒  x = b − a.        x − a = b  ⇒  x = b + a.',
        ],
        examples: [
          {
            problem: 'Tìm x, biết: x + [[3/4]] = [[1/2]].',
            steps: [
              'Chuyển [[3/4]] sang vế phải và đổi dấu: x = [[1/2]] − [[3/4]].',
              'Quy đồng mẫu 4: x = [[2/4]] − [[3/4]].',
              'x = [[2 − 3/4]] = [[−1/4]].',
            ],
            answer: 'x = [[−1/4]]',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c1e1', q: 'Tính: [[1/2]] + [[1/3]]', answer: { type: 'number', value: '5/6' }, check: 1 / 2 + 1 / 3, hint: 'Quy đồng mẫu số chung là 6.', solution: ['[[1/2]] = [[3/6]]; [[1/3]] = [[2/6]].', '[[3/6]] + [[2/6]] = [[5/6]].'], skill: 'Cộng hai phân số khác mẫu: nhớ quy đồng mẫu số trước khi cộng.' },
      { id: 'c1e2', q: 'Tính: [[3/4]] − [[5/6]]', answer: { type: 'number', value: '-1/12' }, check: 3 / 4 - 5 / 6, hint: 'Mẫu số chung của 4 và 6 là 12.', solution: ['[[3/4]] = [[9/12]]; [[5/6]] = [[10/12]].', '[[9/12]] − [[10/12]] = [[−1/12]].'], skill: 'Trừ hai phân số khác mẫu: quy đồng rồi trừ tử số, chú ý kết quả có thể âm.' },
      { id: 'c1e3', q: 'Tính: ([[−2/3]]) · [[9/4]]', answer: { type: 'number', value: '-3/2' }, check: (-2 / 3) * (9 / 4), hint: 'Tử nhân tử, mẫu nhân mẫu, rồi rút gọn.', solution: ['([[−2/3]]) · [[9/4]] = [[−18/12]].', 'Rút gọn cho 6: [[−18/12]] = [[−3/2]].'], skill: 'Nhân hai số hữu tỉ và rút gọn kết quả.' },
      { id: 'c1e4', q: 'Tính: ([[−4/5]]) : [[2/15]]', answer: { type: 'number', value: '-6' }, check: (-4 / 5) / (2 / 15), hint: 'Chia cho [[2/15]] là nhân với [[15/2]].', solution: ['([[−4/5]]) · [[15/2]] = [[−60/10]].', '[[−60/10]] = −6.'], skill: 'Chia số hữu tỉ: nhân với số nghịch đảo của số chia.' },
      { id: 'c1e5', q: 'Tính: ([[−1/2]])³', answer: { type: 'number', value: '-1/8' }, check: (-1 / 2) ** 3, hint: 'Mũ lẻ thì kết quả giữ dấu âm.', solution: ['([[−1/2]])³ = [[(−1)³/2³]] = [[−1/8]].'], skill: 'Lũy thừa của số âm: mũ chẵn ra số dương, mũ lẻ ra số âm.' },
      { id: 'c1e6', q: 'Tìm x, biết: x − [[2/5]] = [[1/10]]', answer: { type: 'number', value: '1/2' }, check: 1 / 10 + 2 / 5, hint: 'Chuyển [[2/5]] sang vế phải: dấu "−" thành "+".', solution: ['x = [[1/10]] + [[2/5]] = [[1/10]] + [[4/10]].', 'x = [[5/10]] = [[1/2]].'], skill: 'Quy tắc chuyển vế: chuyển số hạng sang vế kia phải đổi dấu.' },
      { id: 'c1e7', q: 'Tìm x, biết: [[2/3]] + x = [[−1/6]]', answer: { type: 'number', value: '-5/6' }, check: -1 / 6 - 2 / 3, hint: 'x = [[−1/6]] − [[2/3]]. Quy đồng mẫu 6.', solution: ['x = [[−1/6]] − [[2/3]] = [[−1/6]] − [[4/6]].', 'x = [[−5/6]].'], skill: 'Quy tắc chuyển vế: chuyển số hạng sang vế kia phải đổi dấu.' },
      { id: 'c1e8', q: 'Số nào **lớn nhất** trong các số: [[−3/4]]; [[−2/3]]; [[−5/6]]?', answer: { type: 'choice', options: ['[[−3/4]]', '[[−2/3]]', '[[−5/6]]'], correct: 1 }, check: [-3 / 4, -2 / 3, -5 / 6], hint: 'Quy đồng mẫu 12 rồi so sánh tử số. Với số âm, số nào gần 0 hơn thì lớn hơn.', solution: ['[[−3/4]] = [[−9/12]]; [[−2/3]] = [[−8/12]]; [[−5/6]] = [[−10/12]].', '−8 lớn nhất nên [[−2/3]] lớn nhất.'], skill: 'So sánh số hữu tỉ âm: quy đồng mẫu rồi so sánh tử số.' },
    ],
  },

  {
    id: 2,
    title: 'Chương II: Số thực',
    icon: '√',
    intro: 'Chương này giới thiệu số thập phân vô hạn tuần hoàn, căn bậc hai, số vô tỉ, số thực và giá trị tuyệt đối.',
    sections: [
      {
        title: '1. Số thập phân hữu hạn và vô hạn tuần hoàn',
        explain: [
          'Chia tử cho mẫu để đổi phân số ra số thập phân. Có hai trường hợp:',
          '**Hữu hạn:** phép chia dừng lại, ví dụ [[1/4]] = 0,25.',
          '**Vô hạn tuần hoàn:** chữ số lặp lại mãi, ví dụ [[1/3]] = 0,333… = 0,(3). Phần lặp lại gọi là **chu kì**, viết trong ngoặc.',
        ],
        examples: [
          {
            problem: 'Viết [[5/11]] dưới dạng số thập phân.',
            steps: ['Đặt phép chia 5 : 11 = 0,454545…', 'Cụm "45" lặp lại mãi, nên chu kì là 45.'],
            answer: '[[5/11]] = 0,(45)',
          },
        ],
      },
      {
        title: '2. Căn bậc hai số học',
        explain: [
          'Căn bậc hai số học của số a không âm, kí hiệu √a, là số **x không âm** sao cho x² = a.',
          'Ví dụ: √49 = 7 vì 7² = 49;  √0,25 = 0,5 vì 0,5² = 0,25.',
          'Số âm **không có** căn bậc hai số học (vì bình phương của mọi số đều không âm).',
        ],
        examples: [
          {
            problem: 'Tính √[[9/16]].',
            steps: ['Tìm số không âm có bình phương bằng [[9/16]].', '([[3/4]])² = [[9/16]].'],
            answer: '√[[9/16]] = [[3/4]]',
          },
        ],
      },
      {
        title: '3. Số vô tỉ và số thực',
        explain: [
          '**Số vô tỉ** là số thập phân vô hạn **không tuần hoàn**, ví dụ √2 = 1,41421356… hay π = 3,14159…',
          'Số hữu tỉ và số vô tỉ gộp lại gọi là **số thực** (kí hiệu ℝ). Mỗi số thực ứng với một điểm trên trục số.',
          'Nếu a không phải số chính phương (1, 4, 9, 16, 25, …) thì √a là số vô tỉ.',
        ],
        figure: { type: 'numberLine', min: -1, max: 3, den: 1, points: [{ value: 1.41421, label: '√2' }, { value: 2.23607, label: '√5' }], caption: '√2 ≈ 1,41 và √5 ≈ 2,24 trên trục số' },
        examples: [
          {
            problem: 'So sánh √50 và 7.',
            steps: ['Viết 7 = √49.', 'Vì 50 > 49 nên √50 > √49.'],
            answer: '√50 > 7',
          },
        ],
      },
      {
        title: '4. Giá trị tuyệt đối và làm tròn số',
        explain: [
          'Giá trị tuyệt đối |x| là **khoảng cách** từ điểm x đến điểm 0 trên trục số, nên luôn không âm.',
          '|5| = 5;  |−5| = 5;  |0| = 0. Hai số đối nhau có giá trị tuyệt đối bằng nhau.',
          '**Làm tròn:** nếu chữ số bỏ đi đầu tiên ≥ 5 thì cộng 1 vào chữ số giữ lại cuối cùng; nếu < 5 thì giữ nguyên.',
        ],
        figure: { type: 'numberLine', min: -4, max: 4, den: 1, points: [{ value: -3, label: '−3' }, { value: 3, label: '3' }], caption: '−3 và 3 đều cách 0 ba đơn vị: |−3| = |3| = 3' },
        examples: [
          {
            problem: 'Tìm x, biết |x| = 4.',
            steps: ['Tìm các điểm cách 0 đúng 4 đơn vị.', 'Có hai điểm: 4 và −4.'],
            answer: 'x = 4 hoặc x = −4',
          },
          {
            problem: 'Làm tròn 3,14159 đến hàng phần trăm.',
            steps: ['Hàng phần trăm là chữ số 4 (3,1**4**159).', 'Chữ số bỏ đi đầu tiên là 1 < 5 nên giữ nguyên.'],
            answer: '3,14',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c2e1', q: 'Tính: √81', answer: { type: 'number', value: '9' }, check: Math.sqrt(81), hint: 'Số nào bình phương lên bằng 81?', solution: ['9² = 81 và 9 ≥ 0 nên √81 = 9.'], skill: 'Căn bậc hai số học: tìm số không âm có bình phương bằng số đã cho.' },
      { id: 'c2e2', q: 'Tính: √[[4/25]]', answer: { type: 'number', value: '2/5' }, check: Math.sqrt(4 / 25), hint: 'Lấy căn của tử và căn của mẫu.', solution: ['√4 = 2; √25 = 5.', '√[[4/25]] = [[2/5]].'], skill: 'Căn bậc hai số học: tìm số không âm có bình phương bằng số đã cho.' },
      { id: 'c2e3', q: 'Tính: |−7| + |3|', answer: { type: 'number', value: '10' }, check: Math.abs(-7) + Math.abs(3), hint: 'Giá trị tuyệt đối luôn không âm.', solution: ['|−7| = 7; |3| = 3.', '7 + 3 = 10.'], skill: 'Giá trị tuyệt đối là khoảng cách đến 0 nên luôn không âm.' },
      { id: 'c2e4', q: 'Viết [[3/8]] dưới dạng số thập phân.', answer: { type: 'number', value: '0,375' }, check: 3 / 8, hint: 'Chia 3 cho 8.', solution: ['3 : 8 = 0,375.'], skill: 'Đổi phân số ra số thập phân bằng cách chia tử cho mẫu.' },
      { id: 'c2e5', q: 'Số nào là **số vô tỉ**?', answer: { type: 'choice', options: ['√16', '0,(3)', '√5', '[[−2/7]]'], correct: 2 }, hint: 'Số vô tỉ là số thập phân vô hạn không tuần hoàn.', solution: ['√16 = 4 là số hữu tỉ; 0,(3) = [[1/3]] là số hữu tỉ; [[−2/7]] là số hữu tỉ.', '5 không phải số chính phương nên √5 là số vô tỉ.'], skill: 'Nhận biết số vô tỉ: căn của số không chính phương là số vô tỉ.' },
      { id: 'c2e6', q: 'Nếu |x| = 6 thì:', answer: { type: 'choice', options: ['x = 6', 'x = −6', 'x = 6 hoặc x = −6', 'Không có x'], correct: 2 }, hint: 'Có bao nhiêu điểm cách 0 đúng 6 đơn vị?', solution: ['Hai điểm 6 và −6 đều cách 0 sáu đơn vị.'], skill: 'Giải |x| = a (a > 0): có hai giá trị x = a hoặc x = −a.' },
      { id: 'c2e7', q: 'Làm tròn 2,7182 đến hàng phần mười.', answer: { type: 'number', value: '2,7' }, check: Math.round(2.7182 * 10) / 10, hint: 'Nhìn chữ số hàng phần trăm để quyết định.', solution: ['Hàng phần mười là 7; chữ số bỏ đi đầu tiên là 1 < 5.', 'Giữ nguyên: 2,7.'], skill: 'Làm tròn số: so sánh chữ số bỏ đi đầu tiên với 5.' },
      { id: 'c2e8', q: 'So sánh √50 và 7:', answer: { type: 'choice', options: ['√50 > 7', '√50 < 7', '√50 = 7'], correct: 0 }, hint: 'Viết 7 dưới dạng căn bậc hai.', solution: ['7 = √49 và 50 > 49 nên √50 > 7.'], skill: 'So sánh căn bậc hai: đưa về cùng dạng √a rồi so sánh số dưới căn.' },
    ],
  },

  {
    id: 3,
    title: 'Chương III: Góc và đường thẳng song song',
    icon: '📐',
    intro: 'Con sẽ học các cặp góc đặc biệt (kề bù, đối đỉnh), tia phân giác và dấu hiệu nhận biết hai đường thẳng song song.',
    sections: [
      {
        title: '1. Góc kề bù và góc đối đỉnh',
        explain: [
          '**Hai góc kề bù:** có chung một cạnh, hai cạnh còn lại là hai tia đối nhau. Tổng hai góc kề bù = **180°**.',
          '**Hai góc đối đỉnh:** mỗi cạnh của góc này là tia đối của một cạnh góc kia. Hai góc đối đỉnh thì **bằng nhau**.',
        ],
        figure: { type: 'angles', variant: 'keBu', angle: 65, values: ['65°', '115°'], caption: 'Hai góc kề bù: 65° + 115° = 180°' },
        examples: [
          {
            problem: 'Cho ∠yOz = 65°, ∠zOx kề bù với ∠yOz. Tính ∠zOx.',
            steps: ['Hai góc kề bù có tổng 180°.', '∠zOx = 180° − 65° = 115°.'],
            answer: '∠zOx = 115°',
          },
        ],
      },
      {
        title: '2. Tia phân giác của một góc',
        explain: [
          'Tia phân giác của một góc là tia nằm giữa hai cạnh và chia góc đó thành **hai góc bằng nhau**.',
          'Nếu Oz là tia phân giác của ∠xOy thì ∠xOz = ∠zOy = [[1/2]] ∠xOy.',
        ],
        figure: { type: 'angles', variant: 'phanGiac', angle: 80, values: ['40°', '40°'], caption: 'Oz là tia phân giác của ∠xOy = 80°' },
        examples: [
          {
            problem: '∠xOy = 80°, Oz là tia phân giác. Tính ∠xOz.',
            steps: ['Tia phân giác chia đôi góc.', '∠xOz = 80° : 2 = 40°.'],
            answer: '∠xOz = 40°',
          },
        ],
      },
      {
        title: '3. Hai đường thẳng song song',
        explain: [
          'Đường thẳng c cắt hai đường thẳng a và b tại A và B, tạo ra các cặp góc (xem hình, các góc được đánh số 1, 2, 3, 4):',
          '**So le trong:** Â₄ và B̂₂; Â₃ và B̂₁ (nằm giữa a, b, ở hai phía của c).',
          '**Đồng vị:** Â₁ và B̂₁; Â₂ và B̂₂; Â₃ và B̂₃; Â₄ và B̂₄ (cùng vị trí ở hai giao điểm).',
          'Nếu **a // b** thì: các góc so le trong bằng nhau, các góc đồng vị bằng nhau, hai góc **trong cùng phía** (Â₄ và B̂₁) có tổng 180°. Ngược lại, nếu có một cặp so le trong (hoặc đồng vị) bằng nhau thì a // b.',
          '**Tiên đề Euclid:** qua một điểm ở ngoài một đường thẳng chỉ có **một** đường thẳng song song với đường thẳng đó.',
        ],
        figure: { type: 'parallel', highlight: ['A4', 'B2'], values: { A4: '60°', B2: '60°' }, caption: 'a // b: hai góc so le trong Â₄ và B̂₂ bằng nhau' },
        examples: [
          {
            problem: 'Cho a // b và Â₄ = 60°. Tính B̂₂ và B̂₁.',
            steps: [
              'Â₄ và B̂₂ là hai góc so le trong, a // b nên B̂₂ = Â₄ = 60°.',
              'Â₄ và B̂₁ là hai góc trong cùng phía nên Â₄ + B̂₁ = 180°.',
              'B̂₁ = 180° − 60° = 120°.',
            ],
            answer: 'B̂₂ = 60°;  B̂₁ = 120°',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c3e1', q: 'Hai góc kề bù, một góc bằng 72°. Góc còn lại bằng bao nhiêu độ?', answer: { type: 'number', value: '108' }, check: 180 - 72, unit: '°', hint: 'Tổng hai góc kề bù là 180°.', solution: ['180° − 72° = 108°.'], skill: 'Hai góc kề bù có tổng bằng 180°.' },
      { id: 'c3e2', q: 'Hai đường thẳng cắt nhau tạo thành một góc 40°. Góc đối đỉnh với góc đó bằng bao nhiêu độ?', answer: { type: 'number', value: '40' }, check: 40, unit: '°', hint: 'Hai góc đối đỉnh thì bằng nhau.', solution: ['Hai góc đối đỉnh bằng nhau nên góc cần tìm bằng 40°.'], skill: 'Hai góc đối đỉnh thì bằng nhau.' },
      { id: 'c3e3', q: '∠xOy = 120°, Oz là tia phân giác của ∠xOy. Tính ∠xOz (độ).', answer: { type: 'number', value: '60' }, check: 120 / 2, unit: '°', hint: 'Tia phân giác chia đôi góc.', solution: ['∠xOz = 120° : 2 = 60°.'], skill: 'Tia phân giác chia góc thành hai góc bằng nhau.' },
      { id: 'c3e4', q: 'Cho a // b (hình vẽ) và Â₄ = 55°. Tính B̂₂ (độ).', figure: { type: 'parallel', highlight: ['A4', 'B2'], values: { A4: '55°', B2: '?' } }, answer: { type: 'number', value: '55' }, check: 55, unit: '°', hint: 'Â₄ và B̂₂ là hai góc so le trong.', solution: ['a // b nên hai góc so le trong bằng nhau: B̂₂ = Â₄ = 55°.'], skill: 'Hai đường thẳng song song: các góc so le trong bằng nhau.' },
      { id: 'c3e5', q: 'Cho a // b (hình vẽ) và Â₄ = 55°. Tính B̂₁ (độ).', figure: { type: 'parallel', highlight: ['A4', 'B1'], values: { A4: '55°', B1: '?' } }, answer: { type: 'number', value: '125' }, check: 180 - 55, unit: '°', hint: 'Â₄ và B̂₁ là hai góc trong cùng phía.', solution: ['Hai góc trong cùng phía có tổng 180°.', 'B̂₁ = 180° − 55° = 125°.'], skill: 'Hai đường thẳng song song: hai góc trong cùng phía bù nhau (tổng 180°).' },
      { id: 'c3e6', q: 'Đường thẳng c cắt hai đường thẳng a, b và tạo ra một cặp góc so le trong bằng nhau. Khi đó:', answer: { type: 'choice', options: ['a // b', 'a vuông góc với b', 'a cắt b', 'Chưa kết luận được'], correct: 0 }, hint: 'Đây là dấu hiệu nhận biết hai đường thẳng song song.', solution: ['Có một cặp góc so le trong bằng nhau thì a // b.'], skill: 'Dấu hiệu nhận biết hai đường thẳng song song.' },
      { id: 'c3e7', q: 'Qua một điểm M nằm ngoài đường thẳng a, có bao nhiêu đường thẳng song song với a?', answer: { type: 'choice', options: ['Không có', 'Chỉ một', 'Hai', 'Vô số'], correct: 1 }, hint: 'Nhớ lại tiên đề Euclid.', solution: ['Theo tiên đề Euclid, chỉ có đúng một đường thẳng.'], skill: 'Tiên đề Euclid về đường thẳng song song.' },
    ],
  },

  {
    id: 4,
    title: 'Chương IV: Tam giác bằng nhau',
    icon: '🔺',
    intro: 'Con sẽ học tổng ba góc của tam giác, ba trường hợp bằng nhau của tam giác và tính chất tam giác cân.',
    sections: [
      {
        title: '1. Tổng ba góc của một tam giác',
        explain: [
          'Trong mọi tam giác, tổng ba góc bằng **180°**: ∠A + ∠B + ∠C = 180°.',
          'Trong tam giác vuông, hai góc nhọn có tổng **90°** (phụ nhau).',
        ],
        figure: { type: 'triangle', shape: 'scalene', labels: ['A', 'B', 'C'], angles: { 0: '60°', 1: '70°', 2: '?' }, caption: 'Tam giác ABC có ∠A = 60°, ∠B = 70°' },
        examples: [
          {
            problem: 'Tam giác ABC có ∠A = 60°, ∠B = 70°. Tính ∠C.',
            steps: ['∠A + ∠B + ∠C = 180°.', '∠C = 180° − 60° − 70° = 50°.'],
            answer: '∠C = 50°',
          },
        ],
      },
      {
        title: '2. Hai tam giác bằng nhau',
        explain: [
          'Hai tam giác bằng nhau khi có các cạnh tương ứng bằng nhau và các góc tương ứng bằng nhau. Khi viết △ABC = △DEF, phải viết các đỉnh tương ứng **theo đúng thứ tự** (A ↔ D, B ↔ E, C ↔ F).',
          'Ba trường hợp bằng nhau:',
          '• **Cạnh – cạnh – cạnh (c.c.c):** ba cạnh tương ứng bằng nhau.',
          '• **Cạnh – góc – cạnh (c.g.c):** hai cạnh và góc xen giữa bằng nhau.',
          '• **Góc – cạnh – góc (g.c.g):** một cạnh và hai góc kề cạnh đó bằng nhau.',
        ],
        figure: {
          type: 'trianglePair',
          left: { shape: 'scalene', labels: ['A', 'B', 'C'], ticks: { '01': 1, '12': 2, '02': 3 } },
          right: { shape: 'scalene', labels: ['D', 'E', 'F'], ticks: { '01': 1, '12': 2, '02': 3 } },
          caption: 'Các cạnh có cùng số vạch thì bằng nhau: △ABC = △DEF (c.c.c)',
        },
        examples: [
          {
            problem: 'Biết △ABC = △DEF, AB = 5 cm, ∠B = 60°. Tính DE và ∠E.',
            steps: ['A ↔ D, B ↔ E nên cạnh AB tương ứng với cạnh DE.', 'DE = AB = 5 cm.', 'Góc B tương ứng với góc E: ∠E = ∠B = 60°.'],
            answer: 'DE = 5 cm;  ∠E = 60°',
          },
        ],
      },
      {
        title: '3. Tam giác cân và tam giác đều',
        explain: [
          '**Tam giác cân** tại A có hai cạnh bên AB = AC và hai **góc ở đáy bằng nhau**: ∠B = ∠C.',
          '**Tam giác đều** có ba cạnh bằng nhau và mỗi góc bằng **60°**.',
          'Điểm nằm trên **đường trung trực** của đoạn thẳng thì cách đều hai đầu mút của đoạn thẳng đó.',
        ],
        figure: { type: 'triangle', shape: 'isosceles', labels: ['A', 'B', 'C'], ticks: { '01': 1, '02': 1 }, angles: { 0: '40°', 1: '?', 2: '?' }, caption: 'Tam giác ABC cân tại A' },
        examples: [
          {
            problem: '△ABC cân tại A có ∠A = 40°. Tính ∠B và ∠C.',
            steps: ['∠B + ∠C = 180° − 40° = 140°.', 'Tam giác cân tại A nên ∠B = ∠C.', '∠B = ∠C = 140° : 2 = 70°.'],
            answer: '∠B = ∠C = 70°',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c4e1', q: '△ABC có ∠A = 50°, ∠B = 65°. Tính ∠C (độ).', answer: { type: 'number', value: '65' }, check: 180 - 50 - 65, unit: '°', hint: 'Tổng ba góc bằng 180°.', solution: ['∠C = 180° − 50° − 65° = 65°.'], skill: 'Tổng ba góc của tam giác bằng 180°.' },
      { id: 'c4e2', q: '△ABC vuông tại A có ∠B = 38°. Tính ∠C (độ).', figure: { type: 'triangle', shape: 'right', labels: ['B', 'A', 'C'], right: 1, angles: { 0: '38°', 2: '?' } }, answer: { type: 'number', value: '52' }, check: 90 - 38, unit: '°', hint: 'Hai góc nhọn của tam giác vuông có tổng 90°.', solution: ['∠C = 90° − 38° = 52°.'], skill: 'Hai góc nhọn của tam giác vuông phụ nhau (tổng 90°).' },
      { id: 'c4e3', q: '△ABC cân tại A có ∠B = 70°. Tính ∠A (độ).', answer: { type: 'number', value: '40' }, check: 180 - 2 * 70, unit: '°', hint: 'Tam giác cân tại A thì ∠C = ∠B.', solution: ['∠C = ∠B = 70°.', '∠A = 180° − 70° − 70° = 40°.'], skill: 'Tam giác cân: hai góc ở đáy bằng nhau.' },
      { id: 'c4e4', q: '△ABC cân tại A có ∠A = 100°. Tính ∠B (độ).', answer: { type: 'number', value: '40' }, check: (180 - 100) / 2, unit: '°', hint: '∠B + ∠C = 180° − 100°, và ∠B = ∠C.', solution: ['∠B + ∠C = 80°.', '∠B = 80° : 2 = 40°.'], skill: 'Tam giác cân: hai góc ở đáy bằng nhau.' },
      { id: 'c4e5', q: 'Biết △MNP = △DEF và MN = 7 cm. Tính DE (cm).', answer: { type: 'number', value: '7' }, check: 7, unit: 'cm', hint: 'M ↔ D, N ↔ E.', solution: ['Cạnh MN tương ứng với cạnh DE nên DE = MN = 7 cm.'], skill: 'Hai tam giác bằng nhau: xác định đúng cạnh tương ứng theo thứ tự đỉnh.' },
      { id: 'c4e6', q: '△ABC và △DEF có AB = DE, BC = EF, CA = FD. Hai tam giác bằng nhau theo trường hợp nào?', answer: { type: 'choice', options: ['c.c.c', 'c.g.c', 'g.c.g', 'Không bằng nhau'], correct: 0 }, hint: 'Đề bài cho bằng nhau những yếu tố nào?', solution: ['Ba cặp cạnh tương ứng bằng nhau: trường hợp cạnh – cạnh – cạnh.'], skill: 'Nhận biết các trường hợp bằng nhau của tam giác (c.c.c, c.g.c, g.c.g).' },
      { id: 'c4e7', q: '△ABC và △DEF có AB = DE, ∠B = ∠E, BC = EF. Hai tam giác bằng nhau theo trường hợp nào?', answer: { type: 'choice', options: ['c.c.c', 'c.g.c', 'g.c.g'], correct: 1 }, hint: 'Góc B có nằm xen giữa hai cạnh AB và BC không?', solution: ['∠B xen giữa AB và BC: trường hợp cạnh – góc – cạnh.'], skill: 'Nhận biết các trường hợp bằng nhau của tam giác (c.c.c, c.g.c, g.c.g).' },
      { id: 'c4e8', q: 'Mỗi góc của tam giác đều bằng bao nhiêu độ?', answer: { type: 'number', value: '60' }, check: 180 / 3, unit: '°', hint: 'Ba góc bằng nhau và có tổng 180°.', solution: ['180° : 3 = 60°.'], skill: 'Tam giác đều có mỗi góc bằng 60°.' },
    ],
  },

  {
    id: 5,
    title: 'Chương V: Thu thập và biểu diễn dữ liệu',
    icon: '📊',
    intro: 'Con sẽ học cách phân loại dữ liệu và đọc, vẽ biểu đồ hình quạt tròn, biểu đồ đoạn thẳng.',
    sections: [
      {
        title: '1. Phân loại dữ liệu',
        explain: [
          '**Dữ liệu định tính:** mô tả tính chất, không phải là số. Ví dụ: màu sắc yêu thích, môn học yêu thích, quê quán.',
          '**Dữ liệu định lượng:** là các số đo, số đếm. Ví dụ: chiều cao, cân nặng, điểm kiểm tra.',
        ],
        figure: { type: 'table', headers: ['Bạn', 'Môn yêu thích', 'Chiều cao (cm)'], rows: [['An', 'Toán', '150'], ['Bình', 'Văn', '145'], ['Chi', 'Toán', '152']], caption: '"Môn yêu thích" là dữ liệu định tính; "Chiều cao" là dữ liệu định lượng' },
        examples: [],
      },
      {
        title: '2. Biểu đồ hình quạt tròn',
        explain: [
          'Cả hình tròn biểu diễn **100%**. Mỗi hình quạt biểu diễn một phần, số phần trăm càng lớn thì hình quạt càng to.',
          'Muốn tính số lượng: **Số lượng = Tổng số × phần trăm**.',
        ],
        figure: { type: 'pie', data: [{ label: 'Toán', value: 40 }, { label: 'Văn', value: 25 }, { label: 'Tiếng Anh', value: 20 }, { label: 'Môn khác', value: 15 }], caption: 'Môn học yêu thích của 40 bạn lớp 7A' },
        examples: [
          {
            problem: 'Lớp 7A có 40 bạn (biểu đồ trên). Có bao nhiêu bạn thích môn Toán?',
            steps: ['Môn Toán chiếm 40%.', 'Số bạn thích Toán = 40 × 40% = 40 × [[40/100]] = 16.'],
            answer: '16 bạn',
          },
        ],
      },
      {
        title: '3. Biểu đồ đoạn thẳng',
        explain: [
          'Biểu đồ đoạn thẳng thể hiện **sự thay đổi** của một đại lượng theo thời gian (theo ngày, tháng, năm…).',
          'Điểm cao nhất ứng với giá trị lớn nhất; đoạn đi lên là tăng, đoạn đi xuống là giảm.',
        ],
        figure: { type: 'line', points: [{ x: 'T2', y: 28 }, { x: 'T3', y: 30 }, { x: 'T4', y: 33 }, { x: 'T5', y: 31 }, { x: 'T6', y: 29 }], yMin: 24, yMax: 36, unit: '°C', caption: 'Nhiệt độ cao nhất các ngày trong tuần' },
        examples: [
          {
            problem: 'Theo biểu đồ, ngày nào nóng nhất? Nhiệt độ tăng hay giảm từ thứ Tư đến thứ Sáu?',
            steps: ['Điểm cao nhất ở T4 (33°C).', 'Từ T4 đến T6 đường đi xuống (33 → 31 → 29): nhiệt độ giảm.'],
            answer: 'Thứ Tư nóng nhất; từ thứ Tư đến thứ Sáu nhiệt độ giảm.',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c5e1', q: 'Dữ liệu nào là dữ liệu **định lượng**?', answer: { type: 'choice', options: ['Màu áo yêu thích', 'Cân nặng của các bạn', 'Tên các môn học', 'Quê quán'], correct: 1 }, hint: 'Dữ liệu định lượng là các số đo, số đếm.', solution: ['Cân nặng là số đo nên là dữ liệu định lượng.'], skill: 'Phân biệt dữ liệu định tính và định lượng.' },
      { id: 'c5e2', q: 'Một lớp có 40 bạn, trong đó 25% thích bóng đá. Có bao nhiêu bạn thích bóng đá?', answer: { type: 'number', value: '10' }, check: (40 * 25) / 100, hint: 'Số lượng = Tổng số × phần trăm.', solution: ['40 × 25% = 40 × [[25/100]] = 10.'], skill: 'Đọc biểu đồ hình quạt: số lượng = tổng × phần trăm.' },
      { id: 'c5e3', q: 'Biểu đồ hình quạt có bốn phần: 35%, 30%, 20% và x%. Tìm x.', answer: { type: 'number', value: '15' }, check: 100 - 35 - 30 - 20, hint: 'Cả hình tròn là 100%.', solution: ['x = 100 − 35 − 30 − 20 = 15.'], skill: 'Biểu đồ hình quạt: tổng các phần bằng 100%.' },
      { id: 'c5e4', q: 'Theo biểu đồ, nhiệt độ cao nhất trong tuần là bao nhiêu °C?', figure: { type: 'line', points: [{ x: 'T2', y: 28 }, { x: 'T3', y: 30 }, { x: 'T4', y: 33 }, { x: 'T5', y: 31 }, { x: 'T6', y: 29 }], yMin: 24, yMax: 36, unit: '°C' }, answer: { type: 'number', value: '33' }, check: Math.max(28, 30, 33, 31, 29), hint: 'Tìm điểm cao nhất trên biểu đồ.', solution: ['Điểm cao nhất ở thứ Tư: 33°C.'], skill: 'Đọc biểu đồ đoạn thẳng: tìm giá trị lớn nhất, nhỏ nhất.' },
      { id: 'c5e5', q: 'Cũng biểu đồ đó: nhiệt độ cao nhất hơn nhiệt độ thấp nhất bao nhiêu °C?', figure: { type: 'line', points: [{ x: 'T2', y: 28 }, { x: 'T3', y: 30 }, { x: 'T4', y: 33 }, { x: 'T5', y: 31 }, { x: 'T6', y: 29 }], yMin: 24, yMax: 36, unit: '°C' }, answer: { type: 'number', value: '5' }, check: Math.max(28, 30, 33, 31, 29) - Math.min(28, 30, 33, 31, 29), hint: 'Thấp nhất là ngày nào?', solution: ['Cao nhất 33°C (T4), thấp nhất 28°C (T2).', '33 − 28 = 5°C.'], skill: 'Đọc biểu đồ đoạn thẳng: tìm giá trị lớn nhất, nhỏ nhất.' },
      { id: 'c5e6', q: 'Để biểu diễn sự thay đổi nhiệt độ qua các ngày, nên dùng biểu đồ nào?', answer: { type: 'choice', options: ['Biểu đồ hình quạt tròn', 'Biểu đồ đoạn thẳng', 'Bảng thống kê'], correct: 1 }, hint: 'Biểu đồ nào thể hiện sự thay đổi theo thời gian?', solution: ['Biểu đồ đoạn thẳng thể hiện sự thay đổi theo thời gian.'], skill: 'Chọn loại biểu đồ phù hợp với dữ liệu.' },
    ],
  },
];

export default chapters;
