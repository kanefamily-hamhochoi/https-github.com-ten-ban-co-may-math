// Nội dung bài học Toán 7 (Kết nối tri thức với cuộc sống) — Chương VI đến X.
// Cú pháp chữ: [[a/b]] = phân số xếp chồng, **chữ** = in đậm (xem components/MathText.jsx).
// Đáp án số được test tự động trong src/__tests__/lessons.test.jsx (trường "check" là phép tính độc lập).

const chapters = [
  {
    id: 6,
    title: 'Chương VI: Tỉ lệ thức và đại lượng tỉ lệ',
    icon: '⚖️',
    intro: 'Con sẽ học tỉ lệ thức, tính chất dãy tỉ số bằng nhau và hai loại đại lượng tỉ lệ thuận, tỉ lệ nghịch — rất hay gặp trong đời sống.',
    sections: [
      {
        title: '1. Tỉ lệ thức',
        explain: [
          'Tỉ lệ thức là đẳng thức của hai tỉ số: [[a/b]] = [[c/d]].',
          '**Tính chất quan trọng:** nếu [[a/b]] = [[c/d]] thì a · d = b · c (tích chéo bằng nhau). Nhờ đó ta tìm được số chưa biết.',
        ],
        examples: [
          {
            problem: 'Tìm x, biết [[x/4]] = [[6/8]].',
            steps: ['Nhân chéo: x · 8 = 4 · 6.', '8x = 24.', 'x = 24 : 8 = 3.'],
            answer: 'x = 3',
          },
        ],
      },
      {
        title: '2. Dãy tỉ số bằng nhau',
        explain: [
          'Nếu [[a/b]] = [[c/d]] thì [[a/b]] = [[c/d]] = [[a + c/b + d]] = [[a − c/b − d]] (mẫu khác 0).',
          'Dùng khi biết **tổng** hoặc **hiệu** của hai số và tỉ số của chúng.',
        ],
        examples: [
          {
            problem: 'Tìm x, y biết [[x/2]] = [[y/3]] và x + y = 20.',
            steps: [
              'Áp dụng dãy tỉ số bằng nhau: [[x/2]] = [[y/3]] = [[x + y/2 + 3]] = [[20/5]] = 4.',
              'x = 2 · 4 = 8.',
              'y = 3 · 4 = 12.',
            ],
            answer: 'x = 8;  y = 12',
          },
        ],
      },
      {
        title: '3. Đại lượng tỉ lệ thuận',
        explain: [
          'y **tỉ lệ thuận** với x nếu y = k · x (k là hằng số khác 0, gọi là **hệ số tỉ lệ**).',
          'x tăng bao nhiêu lần thì y cũng tăng bấy nhiêu lần. Tỉ số [[y/x]] luôn bằng k.',
        ],
        figure: { type: 'table', headers: ['Số kg táo (x)', '1', '2', '3', '5'], rows: [['Số tiền, nghìn đồng (y)', '20', '40', '60', '100']], caption: 'Số tiền tỉ lệ thuận với số kg táo: y = 20 · x' },
        examples: [
          {
            problem: 'Mua 3 kg táo hết 60 nghìn đồng. Mua 5 kg táo hết bao nhiêu tiền?',
            steps: ['Số tiền tỉ lệ thuận với số kg: k = 60 : 3 = 20 (nghìn đồng/kg).', '5 kg: 20 · 5 = 100 (nghìn đồng).'],
            answer: '100 nghìn đồng',
          },
        ],
      },
      {
        title: '4. Đại lượng tỉ lệ nghịch',
        explain: [
          'y **tỉ lệ nghịch** với x nếu x · y = a (a là hằng số khác 0).',
          'x tăng bao nhiêu lần thì y **giảm** bấy nhiêu lần. Ví dụ: càng nhiều người làm thì càng ít ngày xong việc.',
        ],
        figure: { type: 'table', headers: ['Số công nhân (x)', '3', '6', '12'], rows: [['Số ngày làm xong (y)', '20', '10', '5']], caption: 'x · y = 60 luôn không đổi' },
        examples: [
          {
            problem: '6 công nhân làm xong một công việc trong 10 ngày. Hỏi 12 công nhân (năng suất như nhau) làm xong trong mấy ngày?',
            steps: ['Số công nhân và số ngày là hai đại lượng tỉ lệ nghịch: x · y = 6 · 10 = 60.', 'Với 12 công nhân: y = 60 : 12 = 5.'],
            answer: '5 ngày',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c6e1', q: 'Tìm x, biết [[x/5]] = [[12/15]].', answer: { type: 'number', value: '4' }, check: (5 * 12) / 15, hint: 'Nhân chéo: 15 · x = 5 · 12.', solution: ['15x = 60.', 'x = 60 : 15 = 4.'], skill: 'Tỉ lệ thức: dùng tích chéo bằng nhau để tìm số chưa biết.' },
      { id: 'c6e2', q: 'Tìm x, biết [[3/x]] = [[9/12]].', answer: { type: 'number', value: '4' }, check: (3 * 12) / 9, hint: 'Nhân chéo: 9 · x = 3 · 12.', solution: ['9x = 36.', 'x = 36 : 9 = 4.'], skill: 'Tỉ lệ thức: dùng tích chéo bằng nhau để tìm số chưa biết.' },
      { id: 'c6e3', q: 'Biết [[x/3]] = [[y/5]] và x + y = 32. Tìm x.', answer: { type: 'number', value: '12' }, check: (32 / (3 + 5)) * 3, hint: '[[x/3]] = [[y/5]] = [[x + y/3 + 5]].', solution: ['[[x/3]] = [[y/5]] = [[32/8]] = 4.', 'x = 3 · 4 = 12.'], skill: 'Dãy tỉ số bằng nhau: biết tổng thì cộng các tử và các mẫu.' },
      { id: 'c6e4', q: 'y tỉ lệ thuận với x; khi x = 2 thì y = 10. Hệ số tỉ lệ k bằng bao nhiêu?', answer: { type: 'number', value: '5' }, check: 10 / 2, hint: 'y = k · x nên k = [[y/x]].', solution: ['k = 10 : 2 = 5.'], skill: 'Tỉ lệ thuận: hệ số tỉ lệ k = y : x.' },
      { id: 'c6e5', q: '4 cây bút giá 24 nghìn đồng. 7 cây bút cùng loại giá bao nhiêu nghìn đồng?', answer: { type: 'number', value: '42' }, check: (24 / 4) * 7, unit: 'nghìn đồng', hint: 'Giá 1 cây bút là bao nhiêu?', solution: ['1 cây: 24 : 4 = 6 (nghìn đồng).', '7 cây: 6 · 7 = 42 (nghìn đồng).'], skill: 'Bài toán tỉ lệ thuận: tìm giá trị một đơn vị rồi nhân lên.' },
      { id: 'c6e6', q: '5 người làm xong một việc trong 12 ngày. 10 người (năng suất như nhau) làm xong trong mấy ngày?', answer: { type: 'number', value: '6' }, check: (5 * 12) / 10, unit: 'ngày', hint: 'Số người và số ngày tỉ lệ nghịch: tích không đổi.', solution: ['5 · 12 = 60.', '60 : 10 = 6 (ngày).'], skill: 'Bài toán tỉ lệ nghịch: tích x · y không đổi.' },
      { id: 'c6e7', q: 'Hai đại lượng x và y tỉ lệ nghịch với nhau khi:', answer: { type: 'choice', options: ['x + y không đổi', 'x · y không đổi', '[[y/x]] không đổi', 'x − y không đổi'], correct: 1 }, hint: 'Tỉ lệ nghịch: x tăng thì y giảm cùng số lần.', solution: ['Tỉ lệ nghịch: x · y = a (hằng số).'], skill: 'Phân biệt tỉ lệ thuận (y : x không đổi) và tỉ lệ nghịch (x · y không đổi).' },
    ],
  },

  {
    id: 7,
    title: 'Chương VII: Biểu thức đại số và đa thức một biến',
    icon: '🔤',
    intro: 'Con sẽ học tính giá trị biểu thức, đa thức một biến (bậc, hệ số, nghiệm) và cộng, trừ, nhân đa thức.',
    sections: [
      {
        title: '1. Biểu thức đại số và giá trị của nó',
        explain: [
          'Biểu thức đại số chứa số, chữ (biến) và các phép tính, ví dụ 2x + 3 hay 3x² − 1.',
          'Muốn tính giá trị: **thay số vào chữ** rồi tính theo thứ tự: lũy thừa → nhân, chia → cộng, trừ.',
        ],
        examples: [
          {
            problem: 'Tính giá trị của 3x² − 1 tại x = −2.',
            steps: ['Thay x = −2: 3 · (−2)² − 1.', '(−2)² = 4 nên 3 · 4 − 1.', '= 12 − 1 = 11.'],
            answer: '11',
          },
        ],
      },
      {
        title: '2. Đa thức một biến',
        explain: [
          'Đa thức một biến là tổng các đơn thức của cùng một biến, ví dụ P(x) = x³ + 3x² − 4x − 2.',
          'Sắp xếp theo **lũy thừa giảm dần** của biến. **Bậc** là số mũ lớn nhất. **Hệ số cao nhất** là hệ số của hạng tử có bậc cao nhất. **Hệ số tự do** là hạng tử không chứa biến.',
        ],
        examples: [
          {
            problem: 'Thu gọn và sắp xếp P(x) = 3x² − 5x + x³ − 2 + x. Tìm bậc, hệ số cao nhất và hệ số tự do.',
            steps: [
              'Gộp các hạng tử đồng dạng: −5x + x = −4x.',
              'Sắp xếp giảm dần: P(x) = x³ + 3x² − 4x − 2.',
              'Bậc 3; hệ số cao nhất là 1 (của x³); hệ số tự do là −2.',
            ],
            answer: 'P(x) = x³ + 3x² − 4x − 2; bậc 3; hệ số cao nhất 1; hệ số tự do −2',
          },
        ],
      },
      {
        title: '3. Nghiệm của đa thức',
        explain: [
          'Số a là **nghiệm** của đa thức P(x) nếu P(a) = 0.',
          'Với đa thức bậc nhất ax + b, cho ax + b = 0 rồi tìm x bằng quy tắc chuyển vế.',
        ],
        examples: [
          {
            problem: 'Tìm nghiệm của đa thức 2x − 6.',
            steps: ['Cho 2x − 6 = 0.', '2x = 6.', 'x = 3.'],
            answer: 'x = 3',
          },
        ],
      },
      {
        title: '4. Cộng, trừ, nhân đa thức',
        explain: [
          '**Cộng, trừ:** bỏ ngoặc (trước ngoặc có dấu "−" thì đổi dấu mọi hạng tử trong ngoặc), rồi gộp các hạng tử đồng dạng.',
          '**Nhân:** nhân mỗi hạng tử của đa thức này với từng hạng tử của đa thức kia, rồi cộng lại.',
        ],
        examples: [
          {
            problem: 'Tính (x + 2)(x − 3).',
            steps: ['x · x + x · (−3) + 2 · x + 2 · (−3).', '= x² − 3x + 2x − 6.', '= x² − x − 6.'],
            answer: 'x² − x − 6',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c7e1', q: 'Tính giá trị của 5x − 7 tại x = 3.', answer: { type: 'number', value: '8' }, check: 5 * 3 - 7, hint: 'Thay x = 3 vào biểu thức.', solution: ['5 · 3 − 7 = 15 − 7 = 8.'], skill: 'Tính giá trị biểu thức đại số: thay số vào biến.' },
      { id: 'c7e2', q: 'Tính giá trị của x² + 2x tại x = −3.', answer: { type: 'number', value: '3' }, check: (-3) ** 2 + 2 * -3, hint: '(−3)² là số dương.', solution: ['(−3)² + 2 · (−3) = 9 − 6 = 3.'], skill: 'Tính giá trị biểu thức đại số: chú ý dấu khi thay số âm.' },
      { id: 'c7e3', q: 'Bậc của đa thức 4x³ − x⁵ + 2 là bao nhiêu?', answer: { type: 'number', value: '5' }, check: Math.max(3, 5, 0), hint: 'Bậc là số mũ lớn nhất của biến.', solution: ['Số mũ lớn nhất là 5 (của x⁵).'], skill: 'Bậc của đa thức là số mũ lớn nhất của biến.' },
      { id: 'c7e4', q: 'Tìm nghiệm của đa thức 3x + 12.', answer: { type: 'number', value: '-4' }, check: -12 / 3, hint: 'Cho 3x + 12 = 0.', solution: ['3x = −12.', 'x = −4.'], skill: 'Tìm nghiệm đa thức bậc nhất: cho đa thức bằng 0 rồi chuyển vế.' },
      { id: 'c7e5', q: 'Hệ số tự do của đa thức (x + 2)(x − 3) là bao nhiêu?', answer: { type: 'number', value: '-6' }, check: 2 * -3, hint: 'Nhân ra rồi tìm hạng tử không chứa x.', solution: ['(x + 2)(x − 3) = x² − x − 6.', 'Hệ số tự do là −6.'], skill: 'Nhân hai đa thức: nhân từng hạng tử rồi thu gọn.' },
      { id: 'c7e6', q: '(2x + 1) − (x − 4) = ?', answer: { type: 'choice', options: ['x − 3', 'x + 5', '3x + 5', 'x + 3'], correct: 1 }, hint: 'Trước ngoặc có dấu "−" thì đổi dấu các hạng tử trong ngoặc.', solution: ['= 2x + 1 − x + 4.', '= x + 5.'], skill: 'Trừ đa thức: bỏ ngoặc có dấu "−" phải đổi dấu.' },
      { id: 'c7e7', q: 'x = 2 có phải là nghiệm của đa thức x² − 4 không?', answer: { type: 'choice', options: ['Có', 'Không'], correct: 0 }, hint: 'Thay x = 2 và xem kết quả có bằng 0 không.', solution: ['2² − 4 = 0 nên x = 2 là nghiệm.'], skill: 'Kiểm tra nghiệm: thay giá trị vào đa thức, bằng 0 thì là nghiệm.' },
    ],
  },

  {
    id: 8,
    title: 'Chương VIII: Làm quen với biến cố và xác suất',
    icon: '🎲',
    intro: 'Con sẽ học phân biệt biến cố chắc chắn, không thể, ngẫu nhiên và tính xác suất trong các trò chơi đơn giản.',
    sections: [
      {
        title: '1. Biến cố',
        explain: [
          '**Biến cố chắc chắn:** luôn xảy ra. **Biến cố không thể:** không bao giờ xảy ra. **Biến cố ngẫu nhiên:** có thể xảy ra hoặc không.',
          'Ví dụ khi gieo một con xúc xắc: "Số chấm không quá 6" là chắc chắn; "Được 7 chấm" là không thể; "Được số chấm chẵn" là ngẫu nhiên.',
        ],
        figure: { type: 'dice', highlight: [2, 4, 6], caption: 'Các mặt có số chấm chẵn: 2, 4, 6' },
        examples: [],
      },
      {
        title: '2. Xác suất của biến cố',
        explain: [
          'Khi các kết quả có khả năng xảy ra như nhau:',
          '**Xác suất = [[Số kết quả thuận lợi/Tổng số kết quả có thể]]**',
          'Xác suất của biến cố chắc chắn là 1, của biến cố không thể là 0, của biến cố ngẫu nhiên nằm giữa 0 và 1.',
        ],
        examples: [
          {
            problem: 'Gieo một con xúc xắc. Tính xác suất được mặt có số chấm chẵn.',
            steps: ['Có 6 kết quả: 1, 2, 3, 4, 5, 6.', 'Kết quả thuận lợi: 2, 4, 6 (3 kết quả).', 'Xác suất = [[3/6]] = [[1/2]].'],
            answer: '[[1/2]]',
          },
          {
            problem: 'Hộp có 3 bóng đỏ và 2 bóng xanh. Lấy ngẫu nhiên 1 bóng. Xác suất lấy được bóng đỏ?',
            steps: ['Tổng số bóng: 3 + 2 = 5.', 'Số bóng đỏ: 3.', 'Xác suất = [[3/5]].'],
            answer: '[[3/5]]',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c8e1', q: 'Gieo một con xúc xắc. Biến cố "Được mặt 7 chấm" là biến cố:', answer: { type: 'choice', options: ['Chắc chắn', 'Không thể', 'Ngẫu nhiên'], correct: 1 }, hint: 'Xúc xắc có mặt 7 chấm không?', solution: ['Xúc xắc chỉ có từ 1 đến 6 chấm nên đây là biến cố không thể.'], skill: 'Phân biệt biến cố chắc chắn, không thể, ngẫu nhiên.' },
      { id: 'c8e2', q: 'Tung một đồng xu. Biến cố "Được mặt sấp" là biến cố:', answer: { type: 'choice', options: ['Chắc chắn', 'Không thể', 'Ngẫu nhiên'], correct: 2 }, hint: 'Có lúc được mặt sấp, có lúc được mặt ngửa.', solution: ['Có thể xảy ra hoặc không nên là biến cố ngẫu nhiên.'], skill: 'Phân biệt biến cố chắc chắn, không thể, ngẫu nhiên.' },
      { id: 'c8e3', q: 'Gieo một con xúc xắc. Xác suất được mặt 6 chấm là bao nhiêu? (viết dạng phân số)', answer: { type: 'number', value: '1/6' }, check: 1 / 6, hint: 'Có 1 kết quả thuận lợi trên 6 kết quả.', solution: ['Xác suất = [[1/6]].'], skill: 'Xác suất = số kết quả thuận lợi : tổng số kết quả.' },
      { id: 'c8e4', q: 'Gieo một con xúc xắc. Xác suất được mặt có số chấm chia hết cho 3 là bao nhiêu?', figure: { type: 'dice', highlight: [3, 6] }, answer: { type: 'number', value: '1/3' }, check: 2 / 6, hint: 'Những mặt nào chia hết cho 3?', solution: ['Mặt 3 và mặt 6: có 2 kết quả thuận lợi.', 'Xác suất = [[2/6]] = [[1/3]].'], skill: 'Xác suất = số kết quả thuận lợi : tổng số kết quả.' },
      { id: 'c8e5', q: 'Hộp có 4 viên bi đỏ và 6 viên bi xanh. Lấy ngẫu nhiên 1 viên. Xác suất lấy được bi đỏ?', answer: { type: 'number', value: '2/5' }, check: 4 / (4 + 6), hint: 'Tổng số bi là bao nhiêu?', solution: ['Tổng: 4 + 6 = 10 viên.', 'Xác suất = [[4/10]] = [[2/5]].'], skill: 'Xác suất = số kết quả thuận lợi : tổng số kết quả.' },
      { id: 'c8e6', q: 'Rút ngẫu nhiên một thẻ trong 10 thẻ ghi số 1 đến 10. Xác suất rút được số nguyên tố?', answer: { type: 'number', value: '2/5' }, check: [2, 3, 5, 7].length / 10, hint: 'Các số nguyên tố từ 1 đến 10 là: 2, 3, 5, 7.', solution: ['Có 4 số nguyên tố: 2, 3, 5, 7.', 'Xác suất = [[4/10]] = [[2/5]].'], skill: 'Xác suất = số kết quả thuận lợi : tổng số kết quả.' },
      { id: 'c8e7', q: 'Xác suất của một biến cố chắc chắn bằng bao nhiêu?', answer: { type: 'number', value: '1' }, check: 1, hint: 'Biến cố chắc chắn luôn xảy ra.', solution: ['Mọi kết quả đều thuận lợi nên xác suất bằng 1.'], skill: 'Xác suất của biến cố chắc chắn là 1, không thể là 0.' },
    ],
  },

  {
    id: 9,
    title: 'Chương IX: Quan hệ giữa các yếu tố trong một tam giác',
    icon: '📏',
    intro: 'Con sẽ học quan hệ giữa góc và cạnh đối diện, bất đẳng thức tam giác và các đường đặc biệt trong tam giác (trung tuyến, phân giác, trung trực, đường cao).',
    sections: [
      {
        title: '1. Góc và cạnh đối diện',
        explain: [
          'Trong một tam giác: **góc lớn hơn thì đối diện cạnh lớn hơn**, và ngược lại cạnh lớn hơn thì đối diện góc lớn hơn.',
          'Cạnh "đối diện" góc A là cạnh không đi qua đỉnh A, tức là cạnh BC.',
          'Từ một điểm ngoài đường thẳng, **đường vuông góc** ngắn hơn mọi đường xiên.',
        ],
        figure: { type: 'triangle', shape: 'scalene', labels: ['A', 'B', 'C'], sides: { '01': '5', '12': '7', '02': '6' }, caption: 'BC = 7 là cạnh lớn nhất nên ∠A là góc lớn nhất' },
        examples: [
          {
            problem: '△ABC có AB = 5 cm, BC = 7 cm, CA = 6 cm. Góc nào lớn nhất?',
            steps: ['Cạnh lớn nhất là BC = 7 cm.', 'Góc đối diện cạnh BC là ∠A.'],
            answer: '∠A lớn nhất',
          },
        ],
      },
      {
        title: '2. Bất đẳng thức tam giác',
        explain: [
          'Trong một tam giác, **mỗi cạnh nhỏ hơn tổng hai cạnh còn lại** và lớn hơn hiệu của chúng.',
          'Để kiểm tra ba độ dài có tạo thành tam giác không: chỉ cần **cạnh lớn nhất < tổng hai cạnh kia**.',
        ],
        examples: [
          {
            problem: 'Ba đoạn thẳng dài 3 cm, 4 cm, 8 cm có tạo thành tam giác không?',
            steps: ['Cạnh lớn nhất là 8 cm.', 'Tổng hai cạnh kia: 3 + 4 = 7.', '8 > 7 nên **không** tạo thành tam giác.'],
            answer: 'Không',
          },
        ],
      },
      {
        title: '3. Các đường đồng quy trong tam giác',
        explain: [
          '**Trung tuyến:** nối đỉnh với trung điểm cạnh đối diện. Ba trung tuyến cắt nhau tại **trọng tâm G**, với AG = [[2/3]] AM (M là trung điểm BC), GM = [[1/3]] AM.',
          '**Phân giác:** giao điểm ba đường phân giác cách đều ba **cạnh**.',
          '**Trung trực:** giao điểm ba đường trung trực cách đều ba **đỉnh**.',
          '**Đường cao:** ba đường cao cùng đi qua một điểm gọi là trực tâm.',
        ],
        figure: { type: 'triangle', shape: 'scalene', labels: ['A', 'B', 'C'], medians: true, caption: 'Ba đường trung tuyến cắt nhau tại trọng tâm G' },
        examples: [
          {
            problem: 'AM là trung tuyến của △ABC, AM = 9 cm, G là trọng tâm. Tính AG và GM.',
            steps: ['AG = [[2/3]] · AM = [[2/3]] · 9 = 6 (cm).', 'GM = AM − AG = 9 − 6 = 3 (cm).'],
            answer: 'AG = 6 cm;  GM = 3 cm',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c9e1', q: '△ABC có AB = 4 cm, BC = 6 cm, AC = 5 cm. Góc nào lớn nhất?', answer: { type: 'choice', options: ['∠A', '∠B', '∠C'], correct: 0 }, hint: 'Tìm cạnh lớn nhất, góc lớn nhất nằm đối diện nó.', solution: ['Cạnh lớn nhất là BC = 6 cm.', 'Góc đối diện BC là ∠A.'], skill: 'Trong tam giác, góc lớn nhất đối diện cạnh lớn nhất.' },
      { id: 'c9e2', q: 'Bộ ba độ dài nào là độ dài ba cạnh của một tam giác?', answer: { type: 'choice', options: ['2 cm, 3 cm, 6 cm', '3 cm, 4 cm, 5 cm', '1 cm, 2 cm, 3 cm', '4 cm, 4 cm, 9 cm'], correct: 1 }, hint: 'Cạnh lớn nhất phải nhỏ hơn tổng hai cạnh kia.', solution: ['3 + 4 = 7 > 5 nên 3, 4, 5 tạo thành tam giác.', '2 + 3 = 5 < 6; 1 + 2 = 3 không lớn hơn 3; 4 + 4 = 8 < 9: đều không được.'], skill: 'Bất đẳng thức tam giác: cạnh lớn nhất nhỏ hơn tổng hai cạnh còn lại.' },
      { id: 'c9e3', q: 'Một tam giác có hai cạnh 3 cm và 8 cm. Độ dài cạnh thứ ba là số nguyên lớn nhất có thể là bao nhiêu cm?', answer: { type: 'number', value: '10' }, check: 3 + 8 - 1, unit: 'cm', hint: 'Cạnh thứ ba phải nhỏ hơn 3 + 8.', solution: ['8 − 3 < cạnh thứ ba < 8 + 3, tức là 5 < cạnh thứ ba < 11.', 'Số nguyên lớn nhất nhỏ hơn 11 là 10.'], skill: 'Bất đẳng thức tam giác: cạnh lớn nhất nhỏ hơn tổng hai cạnh còn lại.' },
      { id: 'c9e4', q: 'AM là trung tuyến của △ABC, AM = 12 cm, G là trọng tâm. Tính AG (cm).', answer: { type: 'number', value: '8' }, check: (2 / 3) * 12, unit: 'cm', hint: 'AG = [[2/3]] AM.', solution: ['AG = [[2/3]] · 12 = 8 (cm).'], skill: 'Trọng tâm G nằm trên trung tuyến AM với AG = 2/3 AM.' },
      { id: 'c9e5', q: 'G là trọng tâm của △ABC, AM là trung tuyến và GM = 4 cm. Tính AM (cm).', answer: { type: 'number', value: '12' }, check: 4 * 3, unit: 'cm', hint: 'GM = [[1/3]] AM.', solution: ['GM = [[1/3]] AM nên AM = 3 · GM = 3 · 4 = 12 (cm).'], skill: 'Trọng tâm G nằm trên trung tuyến AM với AG = 2/3 AM.' },
      { id: 'c9e6', q: 'Giao điểm của ba đường trung trực của tam giác cách đều:', answer: { type: 'choice', options: ['Ba cạnh', 'Ba đỉnh', 'Ba trung điểm'], correct: 1 }, hint: 'Điểm trên trung trực cách đều hai đầu mút đoạn thẳng.', solution: ['Giao điểm ba đường trung trực cách đều ba đỉnh của tam giác.'], skill: 'Phân biệt giao điểm các đường trung trực (cách đều ba đỉnh) và phân giác (cách đều ba cạnh).' },
      { id: 'c9e7', q: 'Từ điểm A nằm ngoài đường thẳng d, đoạn thẳng **ngắn nhất** nối A với d là:', answer: { type: 'choice', options: ['Đường xiên bất kì', 'Đường vuông góc', 'Không xác định'], correct: 1 }, hint: 'So sánh đường vuông góc và đường xiên.', solution: ['Đường vuông góc ngắn hơn mọi đường xiên.'], skill: 'Đường vuông góc ngắn hơn mọi đường xiên.' },
    ],
  },

  {
    id: 10,
    title: 'Chương X: Một số hình khối trong thực tiễn',
    icon: '📦',
    intro: 'Con sẽ học tính diện tích xung quanh và thể tích của hình hộp chữ nhật, hình lập phương và hình lăng trụ đứng.',
    sections: [
      {
        title: '1. Hình hộp chữ nhật và hình lập phương',
        explain: [
          'Hình hộp chữ nhật có 8 đỉnh, 12 cạnh, 6 mặt là hình chữ nhật. Hình lập phương có 6 mặt là hình vuông bằng nhau.',
          'Hình hộp chữ nhật kích thước a, b, chiều cao c: **S xung quanh = 2(a + b) · c**;  **Thể tích V = a · b · c**.',
          'Hình lập phương cạnh a: **S xung quanh = 4a²**;  **V = a³**.',
        ],
        figure: { type: 'solid', variant: 'hop', labels: { a: '5 cm', b: '4 cm', c: '3 cm' }, caption: 'Hình hộp chữ nhật 5 cm × 4 cm, cao 3 cm (nét đứt là cạnh bị khuất)' },
        examples: [
          {
            problem: 'Hình hộp chữ nhật có chiều dài 5 cm, chiều rộng 4 cm, chiều cao 3 cm. Tính diện tích xung quanh và thể tích.',
            steps: ['S xung quanh = 2 · (5 + 4) · 3 = 2 · 9 · 3 = 54 (cm²).', 'V = 5 · 4 · 3 = 60 (cm³).'],
            answer: 'S xq = 54 cm²;  V = 60 cm³',
          },
        ],
      },
      {
        title: '2. Hình lăng trụ đứng tam giác, tứ giác',
        explain: [
          'Hình lăng trụ đứng có hai đáy là hai đa giác bằng nhau, nằm song song; các mặt bên là hình chữ nhật.',
          '**S xung quanh = chu vi đáy × chiều cao**.',
          '**Thể tích V = diện tích đáy × chiều cao**.',
        ],
        figure: { type: 'solid', variant: 'langTruTamGiac', labels: { h: '10 cm', a: '4 cm', b: '3 cm' }, caption: 'Lăng trụ đứng có đáy là tam giác vuông cạnh 3 cm, 4 cm, 5 cm; chiều cao 10 cm' },
        examples: [
          {
            problem: 'Lăng trụ đứng có đáy là tam giác vuông với hai cạnh góc vuông 3 cm, 4 cm, cạnh huyền 5 cm; chiều cao 10 cm. Tính S xung quanh và thể tích.',
            steps: [
              'Chu vi đáy: 3 + 4 + 5 = 12 (cm).',
              'S xung quanh = 12 · 10 = 120 (cm²).',
              'Diện tích đáy (tam giác vuông) = [[1/2]] · 3 · 4 = 6 (cm²).',
              'V = 6 · 10 = 60 (cm³).',
            ],
            answer: 'S xq = 120 cm²;  V = 60 cm³',
          },
        ],
      },
    ],
    exercises: [
      { id: 'c10e1', q: 'Tính thể tích hình hộp chữ nhật có kích thước 6 cm, 5 cm, 4 cm (cm³).', answer: { type: 'number', value: '120' }, check: 6 * 5 * 4, unit: 'cm³', hint: 'V = a · b · c.', solution: ['V = 6 · 5 · 4 = 120 (cm³).'], skill: 'Thể tích hình hộp chữ nhật: V = dài × rộng × cao.' },
      { id: 'c10e2', q: 'Tính diện tích xung quanh hình hộp chữ nhật dài 6 cm, rộng 5 cm, cao 4 cm (cm²).', figure: { type: 'solid', variant: 'hop', labels: { a: '6 cm', b: '5 cm', c: '4 cm' } }, answer: { type: 'number', value: '88' }, check: 2 * (6 + 5) * 4, unit: 'cm²', hint: 'S xq = 2(a + b) · c.', solution: ['S xq = 2 · (6 + 5) · 4 = 2 · 11 · 4 = 88 (cm²).'], skill: 'Diện tích xung quanh hình hộp chữ nhật: 2(dài + rộng) × cao.' },
      { id: 'c10e3', q: 'Tính thể tích hình lập phương cạnh 3 cm (cm³).', answer: { type: 'number', value: '27' }, check: 3 ** 3, unit: 'cm³', hint: 'V = a³.', solution: ['V = 3³ = 27 (cm³).'], skill: 'Hình lập phương cạnh a: V = a³, S xung quanh = 4a².' },
      { id: 'c10e4', q: 'Tính diện tích xung quanh hình lập phương cạnh 3 cm (cm²).', figure: { type: 'solid', variant: 'lapPhuong', labels: { a: '3 cm' } }, answer: { type: 'number', value: '36' }, check: 4 * 3 ** 2, unit: 'cm²', hint: 'S xq = 4a² (bốn mặt bên).', solution: ['S xq = 4 · 3² = 4 · 9 = 36 (cm²).'], skill: 'Hình lập phương cạnh a: V = a³, S xung quanh = 4a².' },
      { id: 'c10e5', q: 'Lăng trụ đứng tam giác có diện tích đáy 10 cm², chiều cao 7 cm. Tính thể tích (cm³).', answer: { type: 'number', value: '70' }, check: 10 * 7, unit: 'cm³', hint: 'V = diện tích đáy × chiều cao.', solution: ['V = 10 · 7 = 70 (cm³).'], skill: 'Thể tích lăng trụ đứng: diện tích đáy × chiều cao.' },
      { id: 'c10e6', q: 'Lăng trụ đứng tứ giác có đáy là hình vuông cạnh 4 cm, chiều cao 5 cm. Tính diện tích xung quanh (cm²).', answer: { type: 'number', value: '80' }, check: 4 * 4 * 5, unit: 'cm²', hint: 'S xq = chu vi đáy × chiều cao.', solution: ['Chu vi đáy: 4 · 4 = 16 (cm).', 'S xq = 16 · 5 = 80 (cm²).'], skill: 'Diện tích xung quanh lăng trụ đứng: chu vi đáy × chiều cao.' },
      { id: 'c10e7', q: 'Hình lập phương có bao nhiêu cạnh?', answer: { type: 'choice', options: ['6', '8', '12'], correct: 2 }, hint: 'Đếm 4 cạnh đáy dưới, 4 cạnh đáy trên và các cạnh đứng.', solution: ['4 + 4 + 4 = 12 cạnh.'], skill: 'Hình hộp chữ nhật, hình lập phương có 8 đỉnh, 12 cạnh, 6 mặt.' },
    ],
  },
];

export default chapters;
